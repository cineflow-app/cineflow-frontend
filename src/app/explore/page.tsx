import { Suspense } from 'react';
import { getExploreInitialData } from '@/lib/server-api';
import { ExploreClient } from '@/components/explore/ExploreClient';
import { MovieGridSkeleton } from '@/components/ui/Skeletons';

export const revalidate = 120;

export default async function ExplorePage() {
  const initialData = await getExploreInitialData();
  return (
    <Suspense fallback={<MovieGridSkeleton count={10} />}>
      <ExploreClient {...initialData} />
    </Suspense>
  );
}
