'use client';

import { cn } from '@/lib/utils';
import {
	cloneElement,
	createContext,
	isValidElement,
	ReactElement,
	useContext,
	useEffect,
	useRef,
	useState,
} from 'react';

// Context for dropdown state
interface DropdownContextValue {
	isOpen: boolean;
	setIsOpen: (open: boolean) => void;
}

const DropdownContext = createContext<DropdownContextValue | null>(null);

function useDropdown() {
	const context = useContext(DropdownContext);
	if (!context) {
		throw new Error('Dropdown components must be used within a DropdownMenu');
	}
	return context;
}

interface DropdownMenuProps {
	children: React.ReactNode;
	trigger?: React.ReactNode;
	align?: 'left' | 'right';
}

export function DropdownMenu({
	children,
	trigger,
	align = 'right',
}: DropdownMenuProps) {
	const [isOpen, setIsOpen] = useState(false);
	const menuRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		function handleClickOutside(event: MouseEvent) {
			if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
				setIsOpen(false);
			}
		}

		document.addEventListener('mousedown', handleClickOutside);
		return () => document.removeEventListener('mousedown', handleClickOutside);
	}, []);

	// Simple trigger prop pattern
	if (trigger) {
		return (
			<div className='relative inline-block' ref={menuRef}>
				<button
					onClick={() => setIsOpen(!isOpen)}
					className='p-1.5 rounded-md text-zinc-500 hover:text-zinc-700 hover:bg-zinc-100 transition-colors'
				>
					{trigger}
				</button>
				{isOpen && (
					<div
						className={cn(
							'absolute z-50 mt-1 min-w-[160px] rounded-lg border bg-white py-1 shadow-lg',
							align === 'right' ? 'right-0' : 'left-0'
						)}
					>
						<div onClick={() => setIsOpen(false)}>{children}</div>
					</div>
				)}
			</div>
		);
	}

	// Compound component pattern
	return (
		<DropdownContext.Provider value={{ isOpen, setIsOpen }}>
			<div className='relative inline-block' ref={menuRef} data-align={align}>
				{children}
			</div>
		</DropdownContext.Provider>
	);
}

interface DropdownMenuTriggerProps {
	children: React.ReactNode;
	asChild?: boolean;
}

export function DropdownMenuTrigger({
	children,
	asChild = false,
}: DropdownMenuTriggerProps) {
	const { isOpen, setIsOpen } = useDropdown();

	const handleClick = () => setIsOpen(!isOpen);

	if (asChild && isValidElement(children)) {
		return cloneElement(
			children as ReactElement<{ onClick?: () => void; className?: string }>,
			{
				onClick: handleClick,
				className: cn(
					(children as ReactElement<{ className?: string }>).props.className,
					'cursor-pointer'
				),
			}
		);
	}

	return (
		<button
			onClick={handleClick}
			className='p-1.5 rounded-md text-zinc-500 hover:text-zinc-700 hover:bg-zinc-100 transition-colors'
		>
			{children}
		</button>
	);
}

interface DropdownMenuContentProps {
	children: React.ReactNode;
	align?: 'left' | 'right';
}

export function DropdownMenuContent({
	children,
	align = 'right',
}: DropdownMenuContentProps) {
	const { isOpen, setIsOpen } = useDropdown();

	if (!isOpen) return null;

	return (
		<div
			className={cn(
				'absolute z-50 mt-1 min-w-[160px] rounded-lg border bg-white py-1 shadow-lg',
				align === 'right' ? 'right-0' : 'left-0'
			)}
		>
			<div onClick={() => setIsOpen(false)}>{children}</div>
		</div>
	);
}

interface DropdownMenuItemProps {
	onClick?: () => void;
	children: React.ReactNode;
	variant?: 'default' | 'danger';
	disabled?: boolean;
}

export function DropdownMenuItem({
	onClick,
	children,
	variant = 'default',
	disabled = false,
}: DropdownMenuItemProps) {
	return (
		<button
			onClick={onClick}
			disabled={disabled}
			className={cn(
				'w-full px-3 py-2 text-left text-sm transition-colors flex items-center gap-2',
				variant === 'danger'
					? 'text-red-600 hover:bg-red-50'
					: 'text-zinc-700 hover:bg-zinc-100',
				disabled && 'opacity-50 cursor-not-allowed'
			)}
		>
			{children}
		</button>
	);
}

export function DropdownMenuSeparator() {
	return <div className='my-1 border-t border-zinc-200' />;
}
