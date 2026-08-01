import type {
  ServiceItem,
  PricingPlan,
  FAQItem,
  StatItem,
} from '@/types';

// Animated statistics shown on the home page
export const stats: StatItem[] = [
  { label: 'Packages Delivered', value: '2.8', suffix: 'M+', icon: 'package' },
  { label: 'Countries Served', value: '190', suffix: '+', icon: 'globe' },
  { label: 'Active Shipments', value: '45', suffix: 'K+', icon: 'truck' },
  { label: 'Customer Satisfaction', value: '99.2', suffix: '%', icon: 'smile' },
];

// Services offered by SwiftTrack Express
export const services: ServiceItem[] = [
  {
    id: 'air-freight',
    title: 'Air Freight',
    description:
      'Time-critical air cargo with priority boarding and express customs clearance for urgent international deliveries.',
    icon: 'plane',
    features: ['Same-day pickup', 'Priority customs', 'Real-time tracking', 'Temperature-controlled'],
    startingPrice: '$99.95',
    transitTime: '1–3 days',
  },
  {
    id: 'road-freight',
    title: 'Road Freight',
    description:
      'Flexible ground transportation across continents with dedicated trucking networks and door-to-door delivery.',
    icon: 'truck',
    features: ['Door-to-door delivery', 'Full & partial loads', 'GPS tracking', 'Cross-border expertise'],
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
      'Guaranteed next-day delivery for urgent packages with priority handling from pickup to dropoff.',
    icon: 'zap',
    features: ['Next-day guarantee', 'Priority handling', 'Signed delivery', 'Weekend service'],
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
      'Optimized routes and priority handling ensure your shipments arrive on time, every time.',
  },
  {
    icon: 'radar',
    title: 'Real-Time Tracking',
    description:
      'Track your package at every step with GPS-enabled location updates and instant status notifications.',
  },
  {
    icon: 'shield',
    title: 'Secure Handling',
    description:
      'Fully insured shipments with tamper-proof packaging and chain-of-custody verification at every checkpoint.',
  },
  {
    icon: 'headset',
    title: '24/7 Customer Support',
    description:
      'Our dedicated support team is available around the clock across all time zones to assist you.',
  },
  {
    icon: 'globe',
    title: 'Trusted Worldwide',
    description:
      'Trusted by over 50,000 businesses across 190+ countries with a 99.2% on-time delivery rate.',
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
      'Basic insurance coverage',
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
      'Real-time GPS tracking',
      'SMS + email notifications',
      'Priority 24/7 support',
      'Enhanced insurance coverage',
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
      'Premium insurance coverage',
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
      'Enter your tracking number (e.g. STX1000234567) in the tracking box on our home page or the Track Shipment page. You will see the current status, location, estimated delivery, and a full timeline of your package journey.',
  },
  {
    question: 'What format is the tracking number?',
    answer:
      'All SwiftTrack Express tracking numbers start with "STX" followed by 10 digits, for example STX1000234567. You receive this number in your shipping confirmation email.',
  },
  {
    question: 'What shipping methods are available?',
    answer:
      'We offer Air Freight, Road Freight, Sea Freight, Express Shipping, Warehousing, and International Shipping. Each method has different transit times and pricing to suit your needs.',
  },
  {
    question: 'How is the estimated delivery date calculated?',
    answer:
      'The estimated delivery date factors in the shipping method, distance, customs processing times, and current transit conditions. It updates in real time as your shipment progresses.',
  },
  {
    question: 'What happens if my shipment is delayed?',
    answer:
      'If your shipment is delayed, the status will show "Delayed" with an explanation in the timeline. Our team proactively works to resolve delays and you will receive notifications with updated delivery estimates.',
  },
  {
    question: 'Is my shipment insured?',
    answer:
      'Yes. All shipments include basic insurance coverage. Business and Enterprise plans offer enhanced and premium coverage options for high-value items.',
  },
  {
    question: 'Can I change the delivery address after shipping?',
    answer:
      'Address changes are possible before the package reaches the destination country. Contact our 24/7 support team immediately with your tracking number to request a redirect.',
  },
  {
    question: 'Do you ship internationally?',
    answer:
      'Yes, we ship to over 190 countries worldwide. Our International Shipping service handles customs documentation, duty management, and multi-modal transport for seamless cross-border delivery.',
  },
];
