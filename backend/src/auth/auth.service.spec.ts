import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import type { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';
import type { MailService } from './mail.service';
import { hashPassword, verifyStoredPassword } from './passwords';

jest.mock('../prisma/prisma.service', () => ({
  PrismaService: class PrismaService {},
}));

type SalonRecord = {
  id: string;
  name: string;
};

type UserRecord = {
  id: string;
  email: string;
  passwordHash: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  avatarUrl: string | null;
  role: 'OWNER';
  salonId: string;
  salon: SalonRecord;
};

type SalonCreateArgs = {
  data: {
    name: string;
  };
};

type UserCreateArgs = {
  data: {
    email: string;
    passwordHash: string;
    firstName: string;
    phone: string | null;
    role: 'OWNER';
    salonId: string;
  };
};

type UserUpdateArgs = {
  where: {
    id: string;
  };
  data: {
    passwordHash: string;
  };
};

type TransactionMock = {
  salon: {
    create(args: SalonCreateArgs): Promise<SalonRecord>;
  };
  user: {
    create(args: UserCreateArgs): Promise<UserRecord>;
  };
};

type RegisterResult = {
  salon: SalonRecord;
  user: UserRecord;
};

type TransactionCallback = (tx: TransactionMock) => Promise<RegisterResult>;

describe('AuthService', () => {
  let service: AuthService;
  let findFirstMock: jest.Mock<Promise<UserRecord | null>, [unknown]>;
  let updateMock: jest.Mock<Promise<UserRecord>, [UserUpdateArgs]>;
  let transactionMock: jest.Mock<
    Promise<RegisterResult>,
    [TransactionCallback]
  >;

  const salon: SalonRecord = {
    id: 'salon-1',
    name: 'Studio',
  };

  const user: UserRecord = {
    id: 'user-1',
    email: 'owner@example.com',
    passwordHash: 'stored-password',
    firstName: 'Owner',
    lastName: null,
    phone: null,
    avatarUrl: null,
    role: 'OWNER',
    salonId: salon.id,
    salon,
  };

  beforeEach(() => {
    findFirstMock = jest.fn<Promise<UserRecord | null>, [unknown]>();
    updateMock = jest.fn<Promise<UserRecord>, [UserUpdateArgs]>();
    transactionMock = jest.fn<Promise<RegisterResult>, [TransactionCallback]>();

    const signAsyncMock = jest
      .fn<Promise<string>, [unknown]>()
      .mockResolvedValue('signed-token');

    const prisma = {
      user: {
        findFirst: findFirstMock,
        update: updateMock,
      },
      $transaction: transactionMock,
    } as unknown as PrismaService;

    const jwtService = {
      signAsync: signAsyncMock,
    } as unknown as JwtService;

    const mailService = {
      sendPasswordResetEmail: jest.fn(),
    } as unknown as MailService;

    const configService = {
      get: jest.fn(),
    } as unknown as ConfigService;

    service = new AuthService(prisma, jwtService, mailService, configService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('hashes passwords and omits the hash when registering', async () => {
    let savedUserArgs: UserCreateArgs | undefined;

    findFirstMock.mockResolvedValue(null);
    transactionMock.mockImplementation((callback) =>
      callback({
        salon: {
          create: (args) => Promise.resolve({ ...salon, name: args.data.name }),
        },
        user: {
          create: (args) => {
            savedUserArgs = args;

            return Promise.resolve({
              ...user,
              email: args.data.email,
              passwordHash: args.data.passwordHash,
              firstName: args.data.firstName,
            });
          },
        },
      }),
    );

    const result = await service.register({
      salonName: ' Studio ',
      firstName: ' Owner ',
      email: ' OWNER@Example.com ',
      password: 'secret123',
      phone: '+380 67 123 45 67',
    });

    expect(savedUserArgs).toBeDefined();
    expect(savedUserArgs?.data.email).toBe('owner@example.com');
    expect(savedUserArgs?.data.phone).toBe('+380 67 123 45 67');
    expect(savedUserArgs?.data.passwordHash).not.toBe('secret123');
    await expect(
      verifyStoredPassword('secret123', savedUserArgs?.data.passwordHash || ''),
    ).resolves.toMatchObject({ isValid: true, needsHashUpgrade: false });
    expect(result.user).not.toHaveProperty('passwordHash');
  });

  it('returns the same generic error for unknown email and wrong password', async () => {
    findFirstMock.mockResolvedValueOnce(null);

    await expect(
      service.login({
        email: 'missing@example.com',
        password: 'secret123',
      }),
    ).rejects.toThrow(
      new UnauthorizedException('Неправильна електронна пошта або пароль.'),
    );

    findFirstMock.mockResolvedValueOnce({
      ...user,
      passwordHash: await hashPassword('correct-password'),
    });

    await expect(
      service.login({
        email: 'owner@example.com',
        password: 'wrong-password',
      }),
    ).rejects.toThrow(
      new UnauthorizedException('Неправильна електронна пошта або пароль.'),
    );
  });

  it('logs in with bcrypt hashes without returning the password hash', async () => {
    findFirstMock.mockResolvedValue({
      ...user,
      passwordHash: await hashPassword('secret123'),
    });

    const result = await service.login({
      email: ' OWNER@example.com ',
      password: 'secret123',
    });

    expect(findFirstMock).toHaveBeenCalledWith({
      where: {
        email: {
          equals: 'owner@example.com',
          mode: 'insensitive',
        },
      },
      include: {
        salon: true,
      },
    });
    expect(updateMock).not.toHaveBeenCalled();
    expect(result.accessToken).toBe('signed-token');
    expect(result.user).not.toHaveProperty('passwordHash');
  });

  it('upgrades a matching legacy plain-text password after login', async () => {
    findFirstMock.mockResolvedValue({
      ...user,
      passwordHash: 'legacy-pass',
    });
    updateMock.mockResolvedValue({
      ...user,
      passwordHash: await hashPassword('legacy-pass'),
    });

    await service.login({
      email: 'owner@example.com',
      password: 'legacy-pass',
    });

    const upgradeArgs = updateMock.mock.calls[0]?.[0];

    expect(upgradeArgs?.where.id).toBe(user.id);
    expect(upgradeArgs?.data.passwordHash).toMatch(/^\$2/);
  });

  it('rejects malformed hash-like values instead of treating them as legacy passwords', async () => {
    findFirstMock.mockResolvedValue({
      ...user,
      passwordHash: '$2b$not-a-valid-bcrypt-hash',
    });

    await expect(
      service.login({
        email: 'owner@example.com',
        password: '$2b$not-a-valid-bcrypt-hash',
      }),
    ).rejects.toThrow(
      new UnauthorizedException('Неправильна електронна пошта або пароль.'),
    );

    expect(updateMock).not.toHaveBeenCalled();
  });
});
