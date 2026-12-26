'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Target, Eye, Award } from 'lucide-react';
import { SiteLayout } from '@/components/site-layout';
import { SectionHeading } from '@/components/section-heading';
import { Button } from '@/components/ui/button';

const values = [
  {
    icon: Target,
    title: 'Our Mission',
    description:
      'To make shipping simple and transparent.',
  },
  {
    icon: Eye,
    title: 'Our Vision',
    description:
      'Customers always know the actual status of their shipment.',
  },
  {
    icon: Award,
    title: 'Our Promise',
    description:
      'We commit to speed, security, and honesty in every shipment.',
  },
];

export default function AboutPage() {
  return (
    <SiteLayout>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border bg-navy py-20 lg:py-28">
        <div className="absolute inset-0 grid-pattern opacity-30" />
        <div className="container relative mx-auto px-4 text-center lg:px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="mb-3 inline-block rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-white">
              About Us
            </span>
            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
              About SwiftTrack Express
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-white/70">
              Shipment registration and status tracking.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Story + image */}
      <section className="py-20 lg:py-28">
        <div className="container mx-auto px-4 lg:px-6">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <img
                src="/images/swift-team-2023.jpg"
                alt="SwiftTrack Express logistics team"
                className="rounded-2xl shadow-card-lg"
              />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <span className="mb-3 inline-block rounded-full bg-primary/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
                Our Story
              </span>
              <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                What We Do
              </h2>
              <div className="mt-6 space-y-4 text-base leading-relaxed text-muted-foreground">
                <p>
                  SwiftTrack Express provides shipment registration and status tracking.
                  Statuses and locations are entered by our team; they are not live GPS
                  positions.
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="bg-muted/30 py-20 lg:py-28">
        <div className="container mx-auto px-4 lg:px-6">
          <SectionHeading
            eyebrow="What Drives Us"
            title="Our Core Values"
            description="The principles that guide every decision we make and every package we deliver."
          />
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {values.map((value, index) => (
              <motion.div
                key={value.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="rounded-2xl border border-border bg-card p-8 text-center shadow-card"
              >
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
                  <value.icon className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-foreground">{value.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {value.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="container mx-auto px-4 text-center lg:px-6">
          <h2 className="text-3xl font-bold tracking-tight text-foreground">
            Ready to Join Our Network?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            Whether you ship one package a month or thousands a day, we have a
            solution for you.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/contact">Get Started</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/services">Explore Services</Link>
            </Button>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
