import { ArrowUpRight, BookOpen } from "lucide-react";
import { GceDownloads } from "./GceDownloads";
import { FreeTopic } from "./FreeTopic";
import { PublicFooter, PublicHeader, urls } from "./PublicShell";
import { contact } from "@/lib/contact";

const guides = [
  ["O Level", "Form 5", "/revision/cameroon-gce-o-level"],
  ["A Level", "Lower Sixth · Upper Sixth", "/revision/cameroon-gce-a-level"],
] as const;

export function GceLibrary({ fr, embedded = false }: { fr: boolean; embedded?: boolean }) {
  const Content = embedded ? "section" : "main";
  return (
    <>
      {!embedded && <PublicHeader fr={fr} other={urls(!fr).gce} />}
      <Content className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-9">
        <p className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-800 dark:text-emerald-300">
          <BookOpen className="size-4" />
          {fr ? "Cameroun · Accès libre" : "Cameroon · Free access"}
        </p>
        <h1 className="font-display text-[clamp(2.4rem,6vw,4rem)] leading-tight tracking-tight">
          {fr ? "Bibliothèque du GCE" : "GCE study library"}
        </h1>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">
          {fr
            ? "Lis les épreuves, les corrigés et les fiches en anglais ici, ou télécharge-les gratuitement."
            : "Read papers, marking guides and notes here, or download them for free."}
        </p>

        <div className="mt-6">
          <GceDownloads fr={fr} />
        </div>
        <div className="my-7 grid gap-3 sm:grid-cols-2">
          {guides.map(([exam, level, href]) => (
            <a
              key={exam}
              href={href}
              className="flex items-center justify-between rounded-2xl border bg-card p-5 hover:border-emerald-700 focus-visible:ring-2"
            >
              <span>
                <span className="block font-semibold">
                  {exam} {fr ? "· Guide en anglais" : "revision guide"}
                </span>
                <span className="text-sm text-muted-foreground">{level}</span>
              </span>
              <ArrowUpRight className="size-5" />
            </a>
          ))}
        </div>
        <FreeTopic fr={fr} />
        <p className="mt-7 text-sm leading-relaxed text-muted-foreground">
          <a
            className="underline underline-offset-4"
            href={contact(fr ? "Droits de diffusion GCE" : "GCE copyright enquiry")}
          >
            {fr ? "Signaler un problème de droits" : "Report a rights concern"}
          </a>
        </p>
      </Content>
      {!embedded && <PublicFooter fr={fr} />}
    </>
  );
}
