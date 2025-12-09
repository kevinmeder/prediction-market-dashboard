import { NavLinks } from '@/components/nav-links';
import { GalleryVerticalEnd } from 'lucide-react';
import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import Link from 'next/link';
import './globals.css';

const geistSans = Geist({
	variable: '--font-geist-sans',
	subsets: ['latin'],
});

const geistMono = Geist_Mono({
	variable: '--font-geist-mono',
	subsets: ['latin'],
});

export const metadata: Metadata = {
	title: 'Prediction Market Dashboard',
	description:
		'A dashboard for tracking and analyzing your Kalshi prediction market portfolio.',
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang='en'>
			<body
				className={`${geistSans.variable} ${geistMono.variable} antialiased`}
			>
				<div className='min-h-screen'>
					<header className='sticky top-0 z-50 border-b bg-white/50 backdrop-blur-md'>
						<div className='flex h-16 items-center px-4 justify-between md:justify-start'>
							{/* Logo */}
							<Link href='/' className='flex items-center gap-3 mr-8'>
								<div className='bg-emerald-600 text-white flex aspect-square size-8 items-center justify-center rounded-lg'>
									<GalleryVerticalEnd className='size-4' />
								</div>
								<span className='font-semibold text-lg'>Portfolio</span>
							</Link>

							{/* Navigation Links */}
							<NavLinks />
						</div>
					</header>
					<main>{children}</main>
				</div>
			</body>
		</html>
	);
}
