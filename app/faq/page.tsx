'use client';

import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { SiteLayout } from '@/components/site-layout';
import { SectionHeading } from '@/components/section-heading';
import { TrackBox } from '@/components/track-box';
import { faqItems } from '@/lib/data';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Headset } from 'lucide-react';

export default function FAQPage() {
  return (
    <SiteLayout>
      {/* Hero */}
      <section className="border-b border-border bg-muted/30 py-16 lg:py-20">
        <div className="container mx-auto px-4 text-center lg:px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="mb-3 inline-block rounded-full bg-primary/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
              FAQ
            </span>
            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Frequently Asked Questions
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
              Find answers to common questions about tracking, shipping, and our
              services. Can&apos;t find what you&apos;re looking for? Contact our team.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Quick track */}
      <section className="py-12">
        <div className="container mx-auto px-4 lg:px-6">
          <div className="mx-auto max-w-2xl">
            <p className="mb-4 text-center text-sm font-medium text-muted-foreground">
              Track your shipment right now:
            </p>
            <TrackBox variant="page" />
          </div>
        </div>
      </section>

      {/* FAQ accordion */}
      <section className="py-12 lg:py-20">
        <div className="container mx-auto px-4 lg:px-6">
          <div className="mx-auto max-w-3xl">
            <Accordion type="single" collapsible className="space-y-3">
              {faqItems.map((item, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                >
                  <AccordionItem
                    value={`item-${index}`}
                    className="overflow-hidden rounded-xl border border-border bg-card px-5 shadow-card"
                  >
                    <AccordionTrigger className="text-left text-base font-semibold text-foreground hover:no-underline">
                      {item.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                      {item.answer}
                    </AccordionContent>
                  </AccordionItem>
                </motion.div>
              ))}
            </Accordion>
          </div>
        </div>
      </section>

      {/* Still have questions */}
      <section className="pb-20">
        <div className="container mx-auto px-4 lg:px-6">
          <div className="mx-auto max-w-2xl rounded-2xl border border-border bg-muted/30 p-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
              <Headset className="h-7 w-7 text-primary" />
            </div>
            <h2 className="text-2xl font-bold text-foreground">Still Have Questions?</h2>
            <p className="mt-2 text-muted-foreground">
              Our 24/7 support team is here to help with any questions you might have.
            </p>
            <Button asChild className="mt-6">
              <Link href="/contact">Contact Support</Link>
            </Button>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
