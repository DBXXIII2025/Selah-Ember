import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMember, getMemberActivity } from "@/app/actions/members";
import { EmptyState, PageContainer } from "@/components/ui/app-ui";

/* eslint-disable @next/next/no-img-element -- Member avatars are user-provided remote URLs. */

export const metadata: Metadata = { title: "Member profile", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string; area?: string; q?: string; sort?: string; page?: string }> };
export default async function MemberPage({ params, searchParams }: Props) {
  const [{ id }, query] = await Promise.all([params, searchParams]); const member = await getMember(id); if (!member) notFound();
  const tab = query.tab === "replies" ? "replies" : "posts"; const area = query.area || "all"; const activity = await getMemberActivity(member.user_id, tab, area, query.q || "", query.sort || "newest", Number(query.page) || 1);
  const href = (changes: Record<string, string>) => `/members/${id}?${new URLSearchParams({ tab, area, sort: query.sort || "newest", ...(query.q ? { q: query.q } : {}), ...changes })}`;
  return <PageContainer className="py-10"><Link href="/members" className="text-sm font-semibold text-[#8a3f1e]">Back to members</Link>
    <header className="mt-6 rounded-2xl border border-[#ead6c5] bg-white/80 p-6"><div className="flex items-center gap-4"><div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-[#ffe2cb] text-2xl font-semibold text-[#8a3f1e]">{member.avatar_url ? <img src={member.avatar_url} alt="" className="h-full w-full object-cover" /> : member.display_name[0]?.toUpperCase()}</div><div><h1 className="text-3xl font-semibold">{member.display_name}</h1>{member.username ? <p className="text-[#67564c]">@{member.username}</p> : null}</div></div>{member.bio ? <p className="mt-5 max-w-3xl whitespace-pre-wrap text-[#67564c]">{member.bio}</p> : null}<dl className="mt-5 grid gap-3 sm:grid-cols-2">{member.church_name ? <div><dt className="text-sm font-semibold">Church</dt><dd>{member.church_name}</dd></div> : null}{member.favorite_verse ? <div><dt className="text-sm font-semibold">Favorite verse</dt><dd>{member.favorite_verse}</dd></div> : null}</dl></header>
    <nav aria-label="Member activity" className="mt-7 flex gap-2"><Link href={href({ tab: "posts", area: "all", page: "1" })} aria-current={tab === "posts" ? "page" : undefined} className={`rounded-full px-5 py-2 font-semibold ${tab === "posts" ? "bg-[#a94720] text-white" : "border border-[#d9b99d]"}`}>Publications</Link><Link href={href({ tab: "replies", area: "all", page: "1" })} aria-current={tab === "replies" ? "page" : undefined} className={`rounded-full px-5 py-2 font-semibold ${tab === "replies" ? "bg-[#a94720] text-white" : "border border-[#d9b99d]"}`}>Replies</Link></nav>
    <form className="mt-5 grid gap-3 rounded-2xl border border-[#ead6c5] bg-white/70 p-4 sm:grid-cols-3"><input type="hidden" name="tab" value={tab}/><label className="text-sm font-semibold">Keywords<input name="q" defaultValue={query.q} className="mt-2 w-full rounded-xl border border-[#d9b99d] px-3 py-2"/></label><label className="text-sm font-semibold">Area<select name="area" defaultValue={area} className="mt-2 w-full rounded-xl border border-[#d9b99d] px-3 py-2"><option value="all">All</option><option value="post">Community posts</option><option value="comment">Community comments</option><option value="testimony">Testimonies</option><option value="group">Groups you can access</option><option value="study_room">Study Rooms you can access</option></select></label><label className="text-sm font-semibold">Sort<select name="sort" defaultValue={query.sort || "newest"} className="mt-2 w-full rounded-xl border border-[#d9b99d] px-3 py-2"><option value="newest">Newest</option><option value="oldest">Oldest</option></select></label><button className="rounded-full bg-[#a94720] px-5 py-2 font-semibold text-white sm:col-span-3 sm:justify-self-start">Apply filters</button></form>
    <section aria-label="Member publications" className="mt-6">
      <h2 className="text-xl font-semibold">{tab === "posts" ? "Published resources" : "Replies"} ({activity.total})</h2>
      <p className="mt-1 text-sm text-[#67564c]">Select a title to read only that publication. Opening another title closes the previous one.</p>
      {activity.items.length ? <ul className="mt-4 divide-y divide-[#ead6c5] rounded-2xl border border-[#ead6c5] bg-white/80">
        {activity.items.map((item) => <li key={`${item.kind}-${item.id}`}>
          <details name="member-publication" className="group">
            <summary className="cursor-pointer rounded-xl px-4 py-3 focus-visible:outline-2 focus-visible:outline-[#8a3f1e] hover:bg-[#fff4e8]">
              <span className="font-semibold break-words">{item.title}</span>
              <span className="ml-2 text-xs text-[#67564c]">{item.kind.replace("_", " ")} · {new Date(item.created_at).toLocaleDateString("en-US", { timeZone: "UTC" })}</span>
            </summary>
            <div className="px-5 pb-5">
              <p className="whitespace-pre-wrap break-words text-[#67564c]">{item.body}</p>
              <Link href={item.href} className="mt-3 inline-block font-semibold text-[#8a3f1e] underline">Open original post and discussion</Link>
            </div>
          </details>
        </li>)}
      </ul> : <EmptyState title="No activity found" description="There is no visible activity matching these filters." />}
    </section>
    <nav aria-label="Member activity pages" className="mt-8 flex justify-between">{activity.page > 1 ? <Link href={href({ page: String(activity.page - 1) })} className="font-semibold text-[#8a3f1e]">Previous</Link> : <span />}{activity.page < activity.pageCount ? <Link href={href({ page: String(activity.page + 1) })} className="font-semibold text-[#8a3f1e]">Next</Link> : null}</nav>
  </PageContainer>;
}
