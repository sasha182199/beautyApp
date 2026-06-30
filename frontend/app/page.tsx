'use client';

import { useEffect } from 'react';

export default function HomePage() {
    useEffect(() => {
        const token = localStorage.getItem('accessToken');

        if (token) {
            window.location.href = '/dashboard';
            return;
        }

        window.location.href = '/login';
    }, []);

    return null;
}