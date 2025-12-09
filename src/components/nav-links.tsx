'use client';

import { DropdownMenu, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

const navLinks = [
	{ title: 'Dashboard', url: '/' },
	{ title: 'Open Positions', url: '/open-positions' },
	{ title: 'History', url: '/history' },
];

// Menu icon component
function MenuIcon({ className }: { className?: string }) {
	return (
		<svg
			xmlns='http://www.w3.org/2000/svg'
			fill='none'
			viewBox='0 0 24 24'
			strokeWidth={1.5}
			stroke='currentColor'
			className={className ?? 'w-5 h-5'}
		>
			<path
				strokeLinecap='round'
				strokeLinejoin='round'
				d='M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5'
			/>
		</svg>
	);
}

export function NavLinks() {
	const pathname = usePathname();
	const router = useRouter();

	// Find current page title for mobile dropdown
	const currentPage =
		navLinks.find((link) => link.url === pathname) || navLinks[0];

	return (
		<>
			{/* Desktop Navigation */}
			<nav className='hidden md:flex items-center gap-1'>
				{navLinks.map((link) => {
					const isActive = link.url === pathname;

					return (
						<Link
							key={link.url}
							href={link.url}
							className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
								isActive
									? 'text-emerald-700 bg-emerald-50'
									: 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
							}`}
						>
							{link.title}
						</Link>
					);
				})}
			</nav>

			{/* Mobile Navigation Dropdown */}
			<div className='md:hidden'>
				<DropdownMenu
					trigger={
						<div className='flex items-center gap-2'>
							<span className='text-sm font-medium'>{currentPage.title}</span>
							<MenuIcon className='w-5 h-5' />
						</div>
					}
					align='right'
				>
					{navLinks.map((link) => {
						const isActive = link.url === pathname;

						return (
							<DropdownMenuItem
								key={link.url}
								onClick={() => router.push(link.url)}
								variant={isActive ? 'default' : 'default'}
							>
								<span
									className={isActive ? 'text-emerald-700 font-medium' : ''}
								>
									{link.title}
								</span>
							</DropdownMenuItem>
						);
					})}
				</DropdownMenu>
			</div>
		</>
	);
}
