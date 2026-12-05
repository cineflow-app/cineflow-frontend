import { HeroSkeleton, MovieGridSkeleton } from '@/components/ui/Skeletons';

export default function Loading() {
  return (
    <div className="space-y-10">
      <HeroSkeleton />
      <MovieGridSkeleton count={4} />
    </div>
  );
}
