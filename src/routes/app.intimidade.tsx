import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app-shell";
import { INTIMACY_TOPICS } from "@/lib/content";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/app/intimidade")({ component: Intimacy });

function Intimacy() {
  const { data: dbTopics } = useQuery({
    queryKey: ["intimacy-topics"],
    queryFn: async () => {
      const { data, error } = await supabase.from("intimacy_topics" as any)
        .select("id,title,sections,is_active,display_order")
        .eq("is_active", true).order("display_order");
      if (error) throw error;
      return data as unknown as { id: string; title: string; sections: { heading: string; body: string }[] }[];
    },
  });

  const topics = dbTopics?.length ? dbTopics : INTIMACY_TOPICS;

  return (
    <div className="container max-w-3xl mx-auto px-4 py-8">
      <PageHeader title="Intimidade com Deus" subtitle="Jejum, oração e crescimento espiritual" />
      <div className="space-y-8">
        {topics.map((t) => (
          <section key={t.id} className="bg-gradient-card rounded-2xl p-6 border border-border shadow-elegant">
            <h2 className="font-serif text-2xl font-bold mb-4 text-gold">{t.title}</h2>
            <Accordion type="single" collapsible>
              {t.sections.map((s, i) => (
                <AccordionItem key={i} value={String(i)}>
                  <AccordionTrigger className="text-left font-medium">{s.heading}</AccordionTrigger>
                  <AccordionContent className="font-reading text-base leading-relaxed whitespace-pre-line">{s.body}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        ))}
      </div>
    </div>
  );
}
