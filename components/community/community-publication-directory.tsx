import Link from "next/link";
import type { CommunityPost } from "@/app/actions/community-posts";

export function CommunityPublicationDirectory({ posts }: Readonly<{ posts: CommunityPost[] }>) {
  const authors = new Map<string, CommunityPost[]>();
  for (const post of posts) {
    const key = post.author_profile_id || post.id;
    const group = authors.get(key) || [];
    group.push(post);
    authors.set(key, group);
  }
  return <div className="space-y-4">
    {Array.from(authors.entries()).map(([key, publications]) => {
      const author = publications[0];
      return <section key={key} className="rounded-2xl border border-[#ead6c5] bg-white/85 p-4 sm:p-5">
        <h3 className="font-semibold text-[#3b312b]">{author.author_profile_id ? <Link className="underline-offset-4 hover:underline" href={`/members/${author.author_profile_id}`}>{author.author_name || "Member"}</Link> : author.author_name || "Member"}</h3>
        <ul className="mt-3 divide-y divide-[#ead6c5]">
          {publications.map(post => <li key={post.id}>
            <Link href={`/community/posts/${post.id}`} className="flex min-h-11 items-center justify-between gap-3 py-3 text-sm font-semibold text-[#8a3f1e] hover:underline">
              <span className="break-words">{post.title || "Community post"}{post.is_pinned ? " · Pinned" : ""}</span>
              <span aria-hidden="true">›</span>
            </Link>
          </li>)}
        </ul>
        {author.author_profile_id ? <Link href={`/members/${author.author_profile_id}`} className="mt-3 inline-block text-sm font-semibold text-[#8a3f1e] underline">View all publications by {author.author_name || "this member"}</Link> : null}
      </section>;
    })}
  </div>;
}
