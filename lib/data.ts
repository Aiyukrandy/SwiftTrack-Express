import type {
  ServiceItem,
  PricingPlan,
  FAQItem,
} from '@/types';

// Services offered by SwiftTrack Express
export const services: ServiceItem[] = [
  {
    id: 'air-freight',
    title: 'Air Freight',
    description:
      'Time-critical air cargo with priority boarding and express customs clearance for urgent international deliveries.',
    icon: 'plane',
    features: ['Same-day pickup', 'Priority customs', 'Status tracking', 'Temperature-controlled'],
    startingPrice: '$99.95',
    transitTime: '1–3 days',
  },
  {
    id: 'road-freight',
    title: 'Road Freight',
    description:
      'Flexible ground transportation across continents with dedicated trucking networks and door-to-door delivery.',
    icon: 'truck',
    features: ['Door-to-door delivery', 'Full & partial loads', 'Status tracking', 'Cross-border expertise'],
    startingPrice: '$55.00',
    transitTime: '2–7 days',
  },
  {
    id: 'sea-freight',
    title: 'Sea Freight',
    description:
      'Cost-effective ocean freight for bulk shipments with full-container and less-than-container load options.',
    icon: 'ship',
    features: ['FCL & LCL options', 'Bulk cargo handling', 'Port-to-port service', 'Most economical'],
    startingPrice: '$35.99',
    transitTime: '7–35 days',
  },
  {
    id: 'express',
    title: 'Express Shipping',
    description:
      'Faster delivery for urgent packages with priority handling from pickup to dropoff.',
    icon: 'zap',
    features: ['Priority handling', 'Signed delivery', 'Weekend service'],
    startingPrice: '$75.00',
    transitTime: '1–2 days',
  },
  {
    id: 'warehousing',
    title: 'Warehousing',
    description:
      'Secure storage and distribution with smart inventory management and seamless fulfillment integration.',
    icon: 'warehouse',
    features: ['Climate-controlled', 'Smart inventory', 'Pick & pack', 'Distribution network'],
    startingPrice: '$14.99',
    transitTime: 'Flexible',
  },
  {
    id: 'international',
    title: 'International Shipping',
    description:
      'End-to-end cross-border logistics with complete customs documentation and duty management.',
    icon: 'globe',
    features: ['Customs clearance', 'Duty management', 'Multi-modal transport', 'DDP & DDU options'],
    startingPrice: '$49.99',
    transitTime: '3–14 days',
  },
];

// Why choose us features
export const whyChooseUs = [
  {
    icon: 'zap',
    title: 'Fast Delivery',
    description:
      'Choose the shipping method that fits your timeline.',
  },
  {
    icon: 'radar',
    title: 'Shipment Tracking',
    description:
      'Look up the latest status our team has recorded for your shipment. Locations are entered by hand and are not live GPS positions.',
  },
  {
    icon: 'shield',
    title: 'Secure Handling',
    description:
      'Shipments are recorded from creation, with a history of each status change.',
  },
  {
    icon: 'headset',
    title: 'Customer Support',
    description:
      'Contact us by email or through the contact form with any question about a shipment.',
  },
];

// Pricing plans
export const pricingPlans: PricingPlan[] = [
  {
    name: 'Pay As You Go',
    price: '$58.99',
    period: 'per shipment',
    description: 'Perfect for occasional shipping needs with no commitment.',
    features: [
      'Up to 5 shipments/month',
      'Standard tracking',
      'Email notifications',
      '7-day support response',
    ],
    cta: 'Start Shipping',
  },
  {
    name: 'Business',
    price: '$149',
    period: 'per month',
    description: 'Ideal for growing businesses with regular shipping volume.',
    features: [
      'Up to 100 shipments/month',
      'Status tracking',
      'SMS + email notifications',
      'Priority support',
      'Custom branding on labels',
      'API access',
    ],
    popular: true,
    cta: 'Start Free Trial',
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    period: 'tailored quote',
    description: 'For high-volume operations requiring dedicated infrastructure.',
    features: [
      'Unlimited shipments',
      'Dedicated account manager',
      'White-label tracking portal',
      'Custom integrations & SLAs',
      'Warehousing & fulfillment',
      'Volume discounts',
    ],
    cta: 'Contact Sales',
  },
];

// FAQ items
export const faqItems: FAQItem[] = [
  {
    question: 'How do I track my shipment?',
    answer:
      'Enter your tracking number (e.g. STX-2026-000001) in the tracking box on our home page or the Track Shipment page. You will see the current status, location, estimated delivery, and a full timeline of your package journey.',
  },
  {
    question: 'What format is the tracking number?',
    answer:
      'All SwiftTrack Express tracking numbers use the format STX-YEAR-NUMBER, for example STX-2026-000001. The sender gives you this number.',
  },
  {
    question: 'What shipping methods are available?',
    answer:
      'We offer Air Freight, Road Freight, Sea Freight, Express Shipping, Warehousing, and International Shipping. Each method has different transit times and pricing to suit your needs.',
  },
  {
    question: 'How is the estimated delivery date calculated?',
    answer:
      'The estimated delivery date factors in the shipping method, distance, customs processing times, and current transit conditions. It is an estimate, not a guarantee.',
  },
  {
    question: 'What happens if my shipment is delayed?',
    answer:
      'If your shipment is delayed, the status will show "Delayed" with an explanation in the timeline. Contact us if the explanation is unclear.',
  },
  {
    question: 'Can I change the delivery address after shipping?',
    answer:
      'Address changes are possible before the package reaches the destination country. Contact us with your tracking number to request a redirect.',
  },
];
