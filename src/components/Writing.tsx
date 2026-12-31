import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr";
import { secondaryButton } from "@/components/ui";
import { person } from "@/content";
import medium from "@/data/medium.json";

type Post = { title: string; url: string; date: string; excerpt: string };

export function Writing() {
  const posts: Post[] = medium.posts;
  return (
    <>
      {posts.length > 0 && (
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {posts.map((post) => (
            <a
              key={post.url}
              href={post.url}
              target="_blank"
              rel="noreferrer"
              className="group rounded-[10px] border border-line p-6 transition-colors hover:border-muted/50 md:p-7"
            >
              <time dateTime={post.date} className="font-mono text-xs text-muted">
                {new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" }).format(new Date(post.date))}
              </time>
              <h3 className="mt-2 flex items-start justify-between gap-4 text-lg font-semibold leading-snug tracking-tight">
                {post.title}
                <ArrowUpRightIcon size={18} className="mt-1 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </h3>
              <p className="mt-3 text-[15px] leading-relaxed text-muted">{post.excerpt}</p>
            </a>
          ))}
        </div>
      )}
      <a href={`https://medium.com/@${person.medium}`} target="_blank" rel="noreferrer" className={`mt-8 ${secondaryButton}`}>
        Read more on Medium
      </a>
    </>
  );
}
