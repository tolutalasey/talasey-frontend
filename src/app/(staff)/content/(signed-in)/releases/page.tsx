import type { Metadata } from 'next';
import { connection } from 'next/server';
import { NEW_RELEASE_FORM, NewReleaseForm, ReleaseList } from '@/features/content-editor';
import {
  CreateDialog,
  NotAllowed,
  Notice,
  PageHeader,
  RocketIcon,
  startStaffCheck,
  staffApi,
} from '@/features/staff';

export const metadata: Metadata = { title: 'Releases' };

interface Props {
  searchParams: Promise<{ message?: string; error?: string }>;
}

export default async function Releases({ searchParams }: Props) {
  const { message, error } = await searchParams;
  const access = startStaffCheck('content', 'content.publish');
  await connection();
  const { data: releases = [] } = await (await staffApi()).GET('/content/releases');
  if (!(await access).allowed) return <NotAllowed />;
  return (
    <>
      <PageHeader
        back={{ href: '/content/', label: 'Content' }}
        title="Releases"
        description="A release puts several changes live at the same moment, like a sale’s pages and questions. Everything in it publishes together, or nothing does."
        actions={
          <CreateDialog
            label="New release"
            title="New release"
            eyebrow="Releases"
            description="Name it, then add drafts to it from their edit pages."
            form={NEW_RELEASE_FORM}
            submitLabel="Start the release"
            busyLabel="Starting…"
            noun="release"
            icon={<RocketIcon />}
          >
            <NewReleaseForm />
          </CreateDialog>
        }
      />
      <Notice message={message} error={error} />
      <ReleaseList releases={releases} now={new Date()} />
    </>
  );
}
