import { PageHeader, Section } from '@/components/layout';
import { Button } from '@/components/ui';
import { useSignOut } from '@/hooks';

import { Appearance } from '../components/Appearance';
import { EmailSettings } from '../components/EmailSettings';
import { PasswordForm } from '../components/PasswordForm';
import { ProfileForm } from '../components/ProfileForm';
import { ProjectRoles } from '../components/ProjectRoles';

export function AccountPage() {
  const signOut = useSignOut();

  return (
    <div className="mx-auto flex w-full max-w-180 flex-col gap-section-gap">
      <PageHeader title="Account settings" lede="These apply to you in every project." />
      <div className="rounded-panel border border-border bg-surface transition-theme">
        <Section
          title="Profile"
          caption="Your profile photo appears beside your name across VeraQA."
        >
          <ProfileForm />
        </Section>
        <Section title="Password">
          <PasswordForm />
        </Section>
        <Section
          title="Email me when"
          caption="You’ll always see these in the app. Switch on the ones you also want by email."
        >
          <EmailSettings />
        </Section>
        <Section
          title="Your projects"
          caption="Your role is set by each project’s project manager or QA lead."
        >
          <ProjectRoles />
        </Section>
      </div>
      <div className="rounded-panel border border-border bg-surface transition-theme">
        <Section title="Appearance" stacked>
          <Appearance />
        </Section>
      </div>
      <Button
        variant="danger"
        loading={signOut.isPending}
        onClick={() => signOut.mutate()}
        className="self-end"
      >
        Sign out
      </Button>
    </div>
  );
}
