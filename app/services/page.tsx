'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Bold, CheckCircle2, Clock, DollarSign } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SiteLayout } from '@/components/site-layout';
import { SectionHeading } from '@/components/section-heading';
import { getIcon } from '@/utils/icons';
import { services, whyChooseUs } from '@/lib/data';

export default function ServicesPage() {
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
              Our Services
            </span>
            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Logistics Services Built for Scale
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
              From single packages to enterprise freight, we provide reliable
              shipping solutions tailored to your delivery timeline and budget.
            </p>
            <p className="mx-auto mt-4 max-w-2xl text-sm text-muted-foreground">
              <strong>Security Deposit:</strong> A refundable security deposit may apply to certain shipments and will be returned after successful delivery confirmation.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Services grid */}
      <section className="py-20 lg:py-28">
        <div className="container mx-auto px-4 lg:px-6">
          <div className="grid gap-8 lg:grid-cols-2">
            {services.map((service, index) => {
              const Icon = getIcon(service.icon);
              return (
                <motion.div
                  key={service.id}
                  id={service.id}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: index * 0.08 }}
                  className="group relative overflow-hidden rounded-2xl border border-border bg-card p-8 shadow-card transition-all duration-300 hover:shadow-card-lg"
                >
                  <div className="flex items-start gap-5">
                    <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-2xl bg-primary/10 transition-colors duration-300 group-hover:bg-primary">
                      <Icon className="h-8 w-8 text-primary transition-colors duration-300 group-hover:text-primary-foreground" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-foreground">
                        {service.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {service.description}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-4">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-muted px-3 py-1.5 text-sm">
                          <DollarSign className="h-4 w-4 text-success" />
                          <span className="font-medium text-foreground">
                            {service.startingPrice}
                          </span>
                          <span className="text-muted-foreground">starting</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-muted px-3 py-1.5 text-sm">
                          <Clock className="h-4 w-4 text-primary" />
                          <span className="font-medium text-foreground">
                            {service.transitTime}
                          </span>
                        </span>
                      </div>

                      <ul className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {service.features.map((feature) => (
                          <li
                            key={feature}
                            className="flex items-center gap-2 text-sm text-muted-foreground"
                          >
                            <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-success" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          <div className="mt-12 text-center">
            <Button asChild size="lg">
              <Link href="/pricing">
                View Pricing Plans
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Why choose us */}
      <section className="bg-muted/30 py-20 lg:py-28">
        <div className="container mx-auto px-4 lg:px-6">
          <SectionHeading
            eyebrow="Why Choose Us"
            title="Built on Trust and Technology"
            description="Every shipment benefits from our commitment to speed, security, and transparency."
          />
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {whyChooseUs.map((item, index) => {
              const Icon = getIcon(item.icon);
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, scale: 0.95 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: index * 0.1 }}
                  className="rounded-2xl border border-border bg-card p-6 shadow-card"
                >
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
