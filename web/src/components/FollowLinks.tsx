import { LogoGithub, LogoLinkedin, LogoSlack, LogoX, LogoYoutube } from '@carbon/icons-react';

/** KmerHosting's social accounts: the same list as the footer of kmerhosting.com. */
const SOCIALS = [
  { label: 'YouTube', href: 'https://www.youtube.com/@kmerhosting', Icon: LogoYoutube },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/company/kmerhosting', Icon: LogoLinkedin },
  { label: 'X', href: 'https://x.com/kmerhosting', Icon: LogoX },
  { label: 'GitHub', href: 'https://github.com/KmerHosting', Icon: LogoGithub },
  { label: 'Slack', href: 'https://kmerhostingworkspace.slack.com', Icon: LogoSlack },
] as const;

/** End of an article: an invitation to follow KmerHosting, with its social accounts. */
export default function FollowLinks({ text }: { text: string }) {
  return (
    <section className="np-follow" aria-label={text}>
      <p>{text}</p>
      <ul>
        {SOCIALS.map(({ label, href, Icon }) => (
          <li key={href}>
            <a href={href} target="_blank" rel="noopener noreferrer me" aria-label={label} title={label}>
              <Icon size={20} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
