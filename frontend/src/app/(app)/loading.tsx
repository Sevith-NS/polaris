import { LoadingBlock } from '@/components/ui/States';

/** Shown inside the shell the moment someone picks a page, until the server has sent it. */
export default function Loading() {
  return <LoadingBlock lines={20} />;
}
