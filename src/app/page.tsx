import { getHomeInitialData } from '@/lib/server-api';
import { HomeClient } from '@/components/home/HomeClient';

export const revalidate = 60;

export default async function HomePage() {
  const initialData = await getHomeInitialData();
  return <HomeClient {...initialData} />;
}
