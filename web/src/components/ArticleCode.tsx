'use client';

import { useI18n } from '@/components/I18n';
import { format } from '@/lib/messages';
import { control } from '@/lib/tracking';
import { CopyButton } from '@carbon/react';

const LANGUAGES: Record<string, string> = {
  bash: 'Bash', sh: 'Shell', shell: 'Shell', powershell: 'PowerShell', javascript: 'JavaScript', typescript: 'TypeScript',
  jsx: 'JSX', tsx: 'TSX', json: 'JSON', yaml: 'YAML', xml: 'XML', html: 'HTML', css: 'CSS', sass: 'Sass', scss: 'SCSS',
  sql: 'SQL', mysql: 'MySQL', php: 'PHP', python: 'Python', go: 'Go', rust: 'Rust', java: 'Java', ruby: 'Ruby', c: 'C',
  cpp: 'C++', csharp: 'C#', ini: 'INI', toml: 'TOML', docker: 'Dockerfile', dockerfile: 'Dockerfile', nginx: 'nginx',
  markdown: 'Markdown', graphql: 'GraphQL', diff: 'Diff',
};

export default function ArticleCode({ code, language }: { code: string; language?: string | null }) {
  const { t } = useI18n();
  const key = language?.toLowerCase() ?? '';
  const label = !key || key === 'plaintext' ? t.code : (LANGUAGES[key] ?? language ?? t.code);
  return (
    <div className="kh-article-code">
      <div className="kh-article-code__bar">
        <span>{label}</span>
        <CopyButton
          {...control('article.copy_code', 'inline')}
          align="left"
          iconDescription={t.copyCode}
          feedback={t.copied}
          onClick={() => { navigator.clipboard?.writeText(code).catch(() => undefined); }}
        />
      </div>
      <pre role="region" aria-label={format(t.codeExample, { label })} tabIndex={0}><code>{code}</code></pre>
    </div>
  );
}
