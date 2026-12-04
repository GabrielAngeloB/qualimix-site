import { createFileRoute } from '@tanstack/react-router'
import { useCallback, useState } from 'react'
import type { Service } from '@/shared/lead'
import { Faq } from '@/components/Faq'
import { FinalCta } from '@/components/FinalCta'
import { FloatingWhatsApp } from '@/components/FloatingWhatsApp'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { Hero } from '@/components/Hero'
import { Highlights } from '@/components/Highlights'
import { HowItWorks } from '@/components/HowItWorks'
import { LeadSection } from '@/components/LeadSection'
import { PrivacyDialog } from '@/components/PrivacyDialog'
import { Services } from '@/components/Services'
import { Testimonials } from '@/components/Testimonials'

const TITLE = 'Qualimix | Concreto Usinado e Pisos de Alta Qualidade'
const DESCRIPTION =
  'Concreto usinado, piso polido e piso sarrafeado com controle de qualidade, entrega pontual e atendimento próximo.'

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: TITLE },
      {
        name: 'description',
        content:
          'Qualimix — qualidade em concreto. Concreto usinado, piso polido e piso sarrafeado com entrega pontual. Solicite seu orçamento.',
      },
      { property: 'og:title', content: TITLE },
      { property: 'og:description', content: DESCRIPTION },
      { property: 'og:type', content: 'website' },
      { property: 'og:locale', content: 'pt_BR' },
      { property: 'og:site_name', content: 'Qualimix' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
    links: [
      {
        rel: 'preload',
        as: 'image',
        type: 'image/webp',
        imageSrcSet: '/img/hero-truck-768.webp 768w, /img/hero-truck-1280.webp 1280w, /img/hero-truck-1376.webp 1376w',
        imageSizes: '100vw',
        fetchPriority: 'high',
      },
    ],
    scripts: [
      {
        type: 'application/ld+json',
        children: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: 'Qualimix',
          slogan: 'Sua obra merece concreto de verdade.',
          telephone: '+55-61-9859-6090',
          description: 'Concreto usinado, piso polido e piso sarrafeado.',
        }),
      },
    ],
  }),
  component: Index,
})

function Index() {
  const [privacyOpen, setPrivacyOpen] = useState(false)
  const [preselect, setPreselect] = useState<{ service: Service; token: number } | null>(null)

  const openPrivacy = useCallback(() => setPrivacyOpen(true), [])
  const requestCall = useCallback((service: Service) => {
    setPreselect({ service, token: Date.now() })
    document.getElementById('cadastro')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  return (
    <div className="min-h-screen">
      <Header />
      <main id="conteudo">
        <Hero />
        <Highlights />
        <Services onRequestCall={requestCall} />
        <LeadSection preselect={preselect} onOpenPrivacy={openPrivacy} />
        <HowItWorks />
        <Testimonials />
        <Faq />
        <FinalCta />
      </main>
      <Footer onOpenPrivacy={openPrivacy} />
      <FloatingWhatsApp />
      <PrivacyDialog open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </div>
  )
}
