'use client';

import type { TeamContent } from '@/types';
import { Github, Twitter, Linkedin, Globe } from 'lucide-react';

const socialIcons: Record<string, React.ElementType> = {
  github: Github,
  twitter: Twitter,
  linkedin: Linkedin,
  dribbble: Globe,
  website: Globe,
};

export function TeamBlockRender({ content }: { content: Record<string, unknown> }) {
  const data = content as unknown as TeamContent;

  return (
    <section className="py-16 px-4">
      <div className="max-w-6xl mx-auto">
        {data.title && <h2 className="text-3xl font-bold text-center mb-3">{data.title}</h2>}
        {data.subtitle && <p className="text-center text-zinc-500 mb-10 max-w-2xl mx-auto">{data.subtitle}</p>}
        <div className={`grid gap-6 ${
          data.columns === 2 ? 'md:grid-cols-2' :
          data.columns === 4 ? 'md:grid-cols-4' :
          'md:grid-cols-3'
        }`}>
          {data.members?.map((member, idx) => (
            <div key={idx} className="text-center p-6 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:shadow-lg transition-shadow">
              <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white text-2xl font-bold overflow-hidden">
                {member.avatar ? (
                  <img src={member.avatar} alt={member.name} className="w-full h-full object-cover" />
                ) : (
                  member.name.slice(0, 1)
                )}
              </div>
              <h3 className="text-lg font-bold">{member.name}</h3>
              <p className="text-sm text-emerald-600 dark:text-emerald-400 mb-2">{member.role}</p>
              {member.bio && <p className="text-sm text-zinc-500 mb-3">{member.bio}</p>}
              {member.socialLinks && member.socialLinks.length > 0 && (
                <div className="flex items-center justify-center gap-2">
                  {member.socialLinks.map((link, li) => {
                    const Icon = socialIcons[link.platform] || Globe;
                    return (
                      <a
                        key={li}
                        href={link.url}
                        className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-500 hover:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition-colors"
                        title={link.platform}
                      >
                        <Icon className="h-4 w-4" />
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
