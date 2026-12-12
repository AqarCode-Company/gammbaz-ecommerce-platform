import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { motion } from 'motion/react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  const variantClasses = {
    primary:
      'bg-[#141413] dark:bg-[#F4F1EA] text-white dark:text-[#141413] shadow-xs hover:bg-[#7A5C38] dark:hover:bg-[#C49A6C] dark:hover:text-[#141413] hover:shadow-sm',
    secondary:
      'bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] text-[#141413] dark:text-[#F4F1EA] shadow-2xs hover:border-[#7A5C38] dark:hover:border-[#C49A6C] hover:bg-[#F8F8F6] dark:hover:bg-[#22211E]',
    ghost:
      'bg-transparent text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA] hover:bg-[#F1F0EC] dark:hover:bg-[#22211E]',
    danger:
      'bg-[#8B3A2B] text-white shadow-xs hover:bg-[#732D20]',
  }[variant];

  const sizeClasses = {
    sm: 'px-3.5 py-2 text-xs rounded-lg',
    md: 'px-5 py-2.5 text-xs rounded-xl',
    lg: 'px-6 py-3.5 text-xs rounded-xl',
  }[size];

  return (
    <motion.button
      type={type}
      disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.985 }}
      transition={{ duration: 0.12 }}
      className={`inline-flex items-center justify-center gap-2 font-medium uppercase tracking-wider transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A5C38]/40 dark:focus-visible:ring-[#C49A6C]/50 ${variantClasses} ${sizeClasses} ${className}`}
      {...(rest as object)}
    >
      {children}
    </motion.button>
  );
}
