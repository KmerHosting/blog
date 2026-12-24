'use client';

import { CopyButton } from '@carbon/react';

const LANGUAGES: Record<string, string> = {
  bash: 'Bash', sh: 'Shell', shell: 'Shell', powershell: 'PowerShell', javascript: 'JavaScript', typescript: 'TypeScript',
  jsx: 'JSX', tsx: 'TSX', json: 'JSON', yaml: 'YAML', xml: 'XML', html: 'HTML', css: 'CSS', sass: 'Sass', scss: 'SCSS',
  sql: 'SQL', mysql: 'MySQL', php: 'PHP', python: 'Python', go: 'Go', rust: 'Rust', java: 'Java', ruby: 'Ruby', c: 'C',
  cpp: 'C++', csharp: 'C#', ini: 'INI', toml: 'TOML', docker: 'Dockerfile', dockerfile: 'Dockerfile', nginx: 'nginx',
  markdown: 'Markdown', graphql: 'GraphQL', diff: 'Diff',
};

export default function ArticleCode({ code, language }: { code: string; language?: string | null }) {
  const key = language?.toLowerCase() ?? '';
  const label = !key || key === 'plaintext' ? 'Code' : (LANGUAGES[key] ?? language);
  return (
    <div className="kh-article-code">
      <div className="kh-article-code__bar">
        <span>{label}</span>
        <CopyButton
          align="left"
          iconDescription="Copy code"
          feedback="Copied"
          onClick={() => { navigator.clipboard?.writeText(code).catch(() => undefined); }}
        />
      </div>
      <pre role="region" aria-label={`${label} example`} tabIndex={0}><code>{code}</code></pre>
    </div>
  );
}
