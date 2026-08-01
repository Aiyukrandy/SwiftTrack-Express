'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Target, Eye, Award, Users, TrendingUp, Globe2 } from 'lucide-react';
import { SiteLayout } from '@/components/site-layout';
import { SectionHeading } from '@/components/section-heading';
import { CountUp } from '@/components/count-up';
import { Button } from '@/components/ui/button';

const values = [
  {
    icon: Target,
    title: 'Our Mission',
    description:
      'To make global shipping effortless by combining cutting-edge tracking technology with reliable, transparent logistics operations.',
  },
  {
    icon: Eye,
    title: 'Our Vision',
    description:
      'A world where every package arrives on time, tracked in real time, and handled with care — no matter the distance or destination.',
  },
  {
    icon: Award,
    title: 'Our Promise',
    description:
      'We commit to speed, security, and honesty in every shipment. If we say it will arrive, it will arrive — and you can track every step.',
  },
];

const milestones = [
  { year: '2015', title: 'Founded in Rotterdam', desc: 'SwiftTrack Express begins with a single warehouse and a vision for transparent logistics.' },
  { year: '2018', title: 'Expanded to 50 Countries', desc: 'Our network grows across Europe, Asia, and the Americas with strategic logistics partnerships.' },
  { year: '2021', title: 'Real-Time Tracking Launch', desc: 'We introduce GPS-enabled tracking and instant status notifications for every shipment.' },
  { year: '2024', title: '190+ Countries Served', desc: 'SwiftTrack Express becomes a trusted logistics partner for over 50,000 businesses worldwide.' },
];

const teamStats = [
  { icon: Users, value: 1200, suffix: '+', label: 'Team Members' },
  { icon: Globe2, value: 190, suffix: '+', label: 'Countries' },
  { icon: TrendingUp, value: 2.8, suffix: 'M+', label: 'Deliveries / Year', decimals: 1 },
  { icon: Award, value: 15, suffix: '', label: 'Industry Awards' },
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
              Delivering Trust Worldwide
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-white/70">
              Since 2015, SwiftTrack Express has been redefining global logistics with
              a relentless focus on transparency, speed, and customer satisfaction.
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
                From a Single Warehouse to a Global Network
              </h2>
              <div className="mt-6 space-y-4 text-base leading-relaxed text-muted-foreground">
                <p>
                  SwiftTrack Express was founded in 2015 with a simple belief: shipping
                  should be transparent, reliable, and accessible to everyone. What
                  started as a single warehouse in Rotterdam has grown into a global
                  logistics network spanning 190+ countries.
                </p>
                <p>
                  We invest heavily in technology — from GPS-enabled real-time tracking
                  to AI-optimized routing — so that every customer knows exactly where
                  their package is and when it will arrive. Our team of 1,200+
                  logistics professionals works around the clock to ensure your
                  shipments are handled with care.
                </p>
                <p>
                  Today, we move over 2.8 million packages per year for more than 50,000
                  businesses, from startups to Fortune 500 enterprises. But our mission
                  remains the same: deliver trust, one package at a time.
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

      {/* Stats */}
      <section className="py-20 lg:py-24">
        <div className="container mx-auto px-4 lg:px-6">
          <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
            {teamStats.map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
                className="rounded-2xl border border-border bg-card p-6 text-center shadow-card"
              >
                <stat.icon className="mx-auto mb-3 h-8 w-8 text-primary" />
                <div className="text-3xl font-bold text-foreground">
                  <CountUp
                    end={stat.value}
                    suffix={stat.suffix}
                    decimals={stat.decimals || 0}
                  />
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{stat.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="bg-muted/30 py-20 lg:py-28">
        <div className="container mx-auto px-4 lg:px-6">
          <SectionHeading
            eyebrow="Our Journey"
            title="Milestones Along the Way"
            description="Key moments that shaped SwiftTrack Express into the logistics leader we are today."
          />
          <div className="mt-14 max-w-3xl">
            {milestones.map((milestone, index) => (
              <motion.div
                key={milestone.year}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="relative flex gap-6 pb-10 last:pb-0"
              >
                {/* Line */}
                {index < milestones.length - 1 && (
                  <div className="absolute left-[27px] top-14 h-full w-px bg-border" />
                )}
                {/* Year circle */}
                <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full border-2 border-primary bg-primary/10 font-bold text-primary">
                  {milestone.year.slice(-2)}
                </div>
                <div className="flex-1 pt-1">
                  <span className="text-sm font-bold text-primary">{milestone.year}</span>
                  <h3 className="mt-1 text-lg font-semibold text-foreground">
                    {milestone.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {milestone.desc}
                  </p>
                </div>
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
