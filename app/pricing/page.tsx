'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Check, ArrowRight, Star } from 'lucide-react';
import { SiteLayout } from '@/components/site-layout';
import { SectionHeading } from '@/components/section-heading';
import { pricingPlans } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function PricingPage() {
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
              Pricing
            </span>
            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Simple, Transparent Pricing
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
              No hidden fees. No surprises. Choose the plan that fits your shipping
              volume and scale up anytime. <br />
              <strong>Security Deposit:</strong> A refundable security deposit may apply to certain shipments and will be returned after successful delivery confirmation.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Pricing cards */}
      <section className="py-20 lg:py-28">
        <div className="container mx-auto px-4 lg:px-6">
          <div className="grid gap-8 lg:grid-cols-3">
            {pricingPlans.map((plan, index) => (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className={cn(
                  'relative flex flex-col rounded-2xl border bg-card p-8 shadow-card transition-all duration-300 hover:shadow-card-lg',
                  plan.popular
                    ? 'border-primary shadow-card-lg lg:-translate-y-4'
                    : 'border-border'
                )}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground shadow-glow">
                      <Star className="h-3.5 w-3.5 fill-current" />
                      Most Popular
                    </span>
                  </div>
                )}

                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-foreground">{plan.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{plan.description}</p>
                </div>

                <div className="mb-6">
                  <span className="text-4xl font-bold tracking-tight text-foreground">
                    {plan.price}
                  </span>
                  <span className="ml-2 text-sm text-muted-foreground">{plan.period}</span>
                </div>

                <ul className="mb-8 flex-1 space-y-3">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm">
                      <span
                        className={cn(
                          'mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full',
                          plan.popular ? 'bg-primary/10' : 'bg-success/10'
                        )}
                      >
                        <Check
                          className={cn(
                            'h-3.5 w-3.5',
                            plan.popular ? 'text-primary' : 'text-success'
                          )}
                        />
                      </span>
                      <span className="text-muted-foreground">{feature}</span>
                    </li>
                  ))}
                </ul>

                <Button
                  asChild
                  size="lg"
                  variant={plan.popular ? 'default' : 'outline'}
                  className="w-full"
                >
                  <Link href={plan.name === 'Enterprise' ? '/contact' : '/track'}>
                    {plan.cta}
                  </Link>
                </Button>
              </motion.div>
            ))}
          </div>

          {/* FAQ teaser */}
          <div className="mx-auto mt-16 max-w-2xl rounded-2xl border border-border bg-muted/30 p-8 text-center">
            <SectionHeading
              eyebrow="Need Help?"
              title="Not Sure Which Plan Is Right?"
              description="Our team can help you choose the best shipping plan based on your volume, routes, and delivery requirements."
            />
            <div className="mt-6">
              <Button asChild size="lg">
                <Link href="/contact">
                  Talk to Sales
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
