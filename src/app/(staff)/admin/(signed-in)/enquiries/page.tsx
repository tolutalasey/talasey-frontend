import type { Metadata } from 'next';
import { EnquiryList } from '@/features/admin';
import {
  NotAllowed,
  PageHeader,
  startStaffCheck,
  staffApi,
  staffStyles as styles,
} from '@/features/staff';

export const metadata: Metadata = { title: 'Enquiries' };

export default async function Enquiries() {
  const access = startStaffCheck('admin', 'enquiries');
  const { data: enquiries = [] } = await (await staffApi()).GET('/admin/enquiries');
  if (!(await access).allowed) return <NotAllowed />;
  return (
    <>
      <PageHeader
        title="Enquiries"
        description="Contact form messages and site survey requests, newest first."
      />
      <section className={`${styles.panel} ${styles.flush}`}>
        <EnquiryList enquiries={enquiries} />
      </section>
    </>
  );
}
