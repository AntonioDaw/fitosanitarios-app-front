import Image, { type ImageProps } from 'next/image';
import { laravelIconSrc } from '@/app/lib/laravel-icons';

export default function LaravelIcon({ src, alt, ...props }: Omit<ImageProps, 'src'> & { src: string }) {
  const path = laravelIconSrc(src);
  return path ? <Image {...props} src={path} alt={alt} /> : null;
}
