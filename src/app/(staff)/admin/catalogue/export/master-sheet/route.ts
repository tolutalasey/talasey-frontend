import { staffDownload } from '@/features/admin';

export function GET(request: Request) {
  return staffDownload(request, '/admin/catalogue/export/master-sheet');
}
