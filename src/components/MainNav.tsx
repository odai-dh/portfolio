'use client';

import Link from 'next/link';
import { Github, Linkedin, Instagram, CookingPot, PanelLeft } from 'lucide-react';
import type { Socials } from '@/lib/markdown';
import { useSidebar } from './ui/sidebar';
import { Button } from './ui/button';
import { ThemeToggle } from './ThemeToggle';
import { useEffect, useState } from 'react';

const navLinks = [
  { href: '#about', label: 'About', number: '01.' },
  { href: '#experience', label: 'Experience', number: '02.' },
  { href: '#projects', label: 'Projects', number: '03.' },
  { href: '#notes', label: 'Notes', number: '04.' },
  { href: '#contact', label: 'Contact', number: '05.' },
];

export function MainNav({ name, socials }: { name: string; socials: Socials }) {
  const { setOpenMobile } = useSidebar();
  const [activeLink, setActiveLink] = useState('');

  useEffect(() => {
    const handleScroll = () => {
      const sections = navLinks.map(link => document.getElementById(link.href.substring(1)));
      const scrollPosition = window.scrollY + window.innerHeight / 2;

      let currentSection = '';
      for (const section of sections) {
        if (section && scrollPosition >= section.offsetTop) {
          currentSection = `#${section.id}`;
        }
      }
      setActiveLink(currentSection);
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll();

    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="flex h-full flex-col p-4">
      <div className="flex items-center justify-between p-2">
        <a href="#hero" aria-label={`${name}, back to top`} className="font-headline text-2xl font-bold text-primary">
          {name.charAt(0)}
        </a>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button
            data-sidebar="trigger"
            variant="ghost"
            size="icon"
            className="h-7 w-7 md:hidden"
            onClick={() => setOpenMobile(false)}
          >
            <PanelLeft />
            <span className="sr-only">Toggle Sidebar</span>
          </Button>
        </div>
      </div>

      <nav className="my-auto flex flex-col items-center justify-center gap-4">
        {navLinks.map(({ href, label, number }) => (
          <a
            key={label}
            href={href}
            onClick={() => {
              setOpenMobile(false);
              setActiveLink(href);
            }}
            className={`
              font-mono text-sm relative
              transition-all duration-300 hover:text-primary 
              md:flex md:flex-col md:items-center md:gap-1
              ${activeLink === href ? 'text-primary scale-110' : 'text-muted-foreground'}
            `}
          >
            <span className="text-primary">{number}</span>
            <span>{label}</span>
            {activeLink === href && (
              <span className="absolute -bottom-2 left-0 right-0 h-0.5 bg-primary animate-in slide-in-from-left duration-300" />
            )}
          </a>
        ))}
      </nav>

      <div className="mt-auto flex justify-center gap-4">
        <a href={socials.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="text-muted-foreground transition-all hover:text-primary hover:scale-110">
          <Github className="h-5 w-5" />
        </a>
        <a href={socials.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="text-muted-foreground transition-all hover:text-primary hover:scale-110">
          <Linkedin className="h-5 w-5" />
        </a>
        <a href={socials.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="text-muted-foreground transition-all hover:text-primary hover:scale-110">
          <Instagram className="h-5 w-5" />
        </a>
        <Link prefetch={false} href="/cooking" aria-label="Odai cooks" className="text-muted-foreground transition-all hover:text-primary hover:scale-110">
          <CookingPot className="h-5 w-5" />
        </Link>
      </div>
    </div>
  );
}