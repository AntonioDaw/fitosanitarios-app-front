import { Roboto, Bebas_Neue, PT_Sans, Red_Hat_Text, Source_Code_Pro } from 'next/font/google';

export const roboto = Roboto({
    subsets: ['latin'],
    weight: ['100', '400', '700'],
});

export const bebas_Neue = Bebas_Neue({
    subsets: ['latin'],
    weight: '400',
});

export const visualHeading = Red_Hat_Text({
    subsets: ['latin'],
    weight: ['600', '700'],
    variable: '--font-visual-heading',
    display: 'swap',
});

export const visualBody = PT_Sans({
    subsets: ['latin'],
    weight: ['400', '700'],
    variable: '--font-visual-body',
    display: 'swap',
});

export const visualNumbers = Source_Code_Pro({
    subsets: ['latin'],
    variable: '--font-visual-numbers',
    display: 'swap',
});
