import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import LogoMark from '@/components/LogoMark'

export const metadata: Metadata = {
  title: 'Terms of Service - kyt',
  description: 'Terms of Service for kyt (kyt.today).',
  alternates: {
    canonical: '/terms',
  },
}

const PROHIBITED_ACTIVITIES = [
  'Systematically retrieve data or other content from the Services to create or compile, directly or indirectly, a collection, compilation, database, or directory without written permission from us.',
  'Trick, defraud, or mislead us and other users, especially in any attempt to learn sensitive account information such as user passwords.',
  'Circumvent, disable, or otherwise interfere with security-related features of the Services, including features that prevent or restrict the use or copying of any Content or enforce limitations on the use of the Services and/or the Content contained therein.',
  'Disparage, tarnish, or otherwise harm, in our opinion, us and/or the Services.',
  'Use any information obtained from the Services in order to harass, abuse, or harm another person.',
  'Make improper use of our support services or submit false reports of abuse or misconduct.',
  'Use the Services in a manner inconsistent with any applicable laws or regulations.',
  'Engage in unauthorized framing of or linking to the Services.',
  'Upload or transmit (or attempt to upload or to transmit) viruses, Trojan horses, or other material, including excessive use of capital letters and spamming (continuous posting of repetitive text), that interferes with any party’s uninterrupted use and enjoyment of the Services or modifies, impairs, disrupts, alters, or interferes with the use, features, functions, operation, or maintenance of the Services.',
  'Engage in any automated use of the system, such as using scripts to send comments or messages, or using any data mining, robots, or similar data gathering and extraction tools.',
  'Delete the copyright or other proprietary rights notice from any Content.',
  'Attempt to impersonate another user or person or use the username of another user.',
  'Upload or transmit (or attempt to upload or to transmit) any material that acts as a passive or active information collection or transmission mechanism, including without limitation, clear graphics interchange formats ("gifs"), 1×1 pixels, web bugs, cookies, or other similar devices.',
  'Interfere with, disrupt, or create an undue burden on the Services or the networks or services connected to the Services.',
  'Harass, annoy, intimidate, or threaten any of our employees or agents engaged in providing any portion of the Services to you.',
  'Attempt to bypass any measures of the Services designed to prevent or restrict access to the Services, or any portion of the Services.',
  "Copy or adapt the Services' software, including but not limited to Flash, PHP, HTML, JavaScript, or other code.",
  'Except as permitted by applicable law, decipher, decompile, disassemble, or reverse engineer any of the software comprising or in any way making up a part of the Services.',
  'Except as may be the result of standard search engine or Internet browser usage, use, launch, develop, or distribute any automated system, including without limitation, any spider, robot, cheat utility, scraper, or offline reader that accesses the Services, or use or launch any unauthorized script or other software.',
  'Use a buying agent or purchasing agent to make purchases on the Services.',
  'Make any unauthorized use of the Services, including collecting usernames and/or email addresses of users by electronic or other means for the purpose of sending unsolicited email, or creating user accounts by automated means or under false pretenses.',
  'Use the Services as part of any effort to compete with us or otherwise use the Services and/or the Content for any revenue-generating endeavor or commercial enterprise.',
  'Use the Services to advertise or offer to sell goods and services.',
  'Sell or otherwise transfer your profile.',
]

const UGC_REPRESENTATIONS = [
  'The creation, distribution, transmission, public display, or performance, and the accessing, downloading, or copying of your Contributions do not and will not infringe the proprietary rights, including but not limited to the copyright, patent, trademark, trade secret, or moral rights of any third party.',
  'You are the creator and owner of or have the necessary licenses, rights, consents, releases, and permissions to use and to authorize us, the Services, and other users of the Services to use your Contributions in any manner contemplated by the Services and these Legal Terms.',
  'You have the written consent, release, and/or permission of each and every identifiable individual person in your Contributions to use the name or likeness of each and every such identifiable individual person.',
  'Your Contributions are not false, inaccurate, or misleading.',
  'Your Contributions are not unsolicited or unauthorized advertising, promotional materials, pyramid schemes, chain letters, spam, mass mailings, or other forms of solicitation.',
  'Your Contributions are not obscene, lewd, lascivious, filthy, violent, harassing, libelous, slanderous, or otherwise objectionable (as determined by us).',
  'Your Contributions do not ridicule, mock, disparage, intimidate, or abuse anyone.',
  'Your Contributions are not used to harass or threaten (in the legal sense of those terms) any other person and to promote violence against a specific person or class of people.',
  'Your Contributions do not violate any applicable law, regulation, or rule.',
  'Your Contributions do not violate the privacy or publicity rights of any third party.',
  'Your Contributions do not violate any applicable law concerning child pornography, or otherwise intended to protect the health or well-being of minors.',
  'Your Contributions do not include any offensive comments that are connected to race, national origin, gender, sexual preference, or physical handicap.',
  'Your Contributions do not otherwise violate, or link to material that violates, any provision of these Legal Terms, or any applicable law or regulation.',
]

export default function TermsPage() {
  return (
    <div className="flex-1 w-full max-w-3xl mx-auto px-5 pt-[calc(2rem+env(safe-area-inset-top))] pb-8 md:py-12 text-zinc-700 dark:text-zinc-300">
      {/* Header */}
      <header className="flex items-center justify-between pb-6 mb-8 border-b border-stone-200/90 dark:border-zinc-900">
        <Link href="/" className="flex items-center gap-3 group">
          <LogoMark className="h-5 w-auto shrink-0 text-zinc-950 dark:text-white" />
          <span className="font-mono text-xs text-zinc-600 group-hover:text-zinc-950 dark:text-zinc-400 dark:group-hover:text-white flex items-center gap-1.5 transition">
            <ArrowLeft className="w-3.5 h-3.5" />
            back to kyt
          </span>
        </Link>
        <div className="flex items-center gap-4 font-mono text-xs text-zinc-500">
          <Link
            href="/about"
            prefetch={false}
            className="hover:text-zinc-900 dark:hover:text-zinc-200 transition"
          >
            about
          </Link>
          <Link
            href="/privacy"
            prefetch={false}
            className="hover:text-zinc-900 dark:hover:text-zinc-200 transition"
          >
            privacy policy
          </Link>
        </div>
      </header>

      <article className="space-y-8 text-sm leading-relaxed">
        <div className="space-y-2">
          <h1 className="text-2xl md:text-3xl font-bold text-zinc-950 dark:text-white tracking-tight">
            Terms of Service
          </h1>
          <p className="font-mono text-xs text-zinc-500">
            Last updated December 01, 2026
          </p>
        </div>

        {/* Agreement */}
        <section id="agreement" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">Agreement to Our Legal Terms</h2>
          <p>
            We are <strong className="text-zinc-900 dark:text-white">Kyt</strong> ("
            <strong className="text-zinc-900 dark:text-white">Company</strong>," "
            <strong className="text-zinc-900 dark:text-white">we</strong>," "
            <strong className="text-zinc-900 dark:text-white">us</strong>," "
            <strong className="text-zinc-900 dark:text-white">our</strong>").
          </p>
          <p>
            We operate the website{' '}
            <a href="https://kyt.today" className="text-orange-600 dark:text-orange-400 hover:underline">
              https://kyt.today
            </a>{' '}
            (the "<strong className="text-zinc-900 dark:text-white">Site</strong>"), as well as any other
            related products and services that refer or link to these legal terms (the "
            <strong className="text-zinc-900 dark:text-white">Legal Terms</strong>") (collectively, the "
            <strong className="text-zinc-900 dark:text-white">Services</strong>").
          </p>
          <p>
            You can contact us by email at{' '}
            <a href="mailto:kyt.support@gmail.com" className="text-orange-600 dark:text-orange-400 hover:underline">
              kyt.support@gmail.com
            </a>
            .
          </p>
          <p>
            These Legal Terms constitute a legally binding agreement made between you, whether
            personally or on behalf of an entity ("<strong className="text-zinc-900 dark:text-white">you</strong>
            "), and Kyt, concerning your access to and use of the Services. You agree that by
            accessing the Services, you have read, understood, and agreed to be bound by all of
            these Legal Terms. IF YOU DO NOT AGREE WITH ALL OF THESE LEGAL TERMS, THEN YOU ARE
            EXPRESSLY PROHIBITED FROM USING THE SERVICES AND YOU MUST DISCONTINUE USE IMMEDIATELY.
          </p>
          <p>
            Supplemental terms and conditions or documents that may be posted on the Services from
            time to time are hereby expressly incorporated herein by reference. We reserve the
            right, in our sole discretion, to make changes or modifications to these Legal Terms
            from time to time. We will alert you about any changes by updating the "Last
            updated" date of these Legal Terms, and you waive any right to receive specific
            notice of each such change. It is your responsibility to periodically review these
            Legal Terms to stay informed of updates.
          </p>
          <p>
            The Services are intended for users who are at least 18 years old. Persons under the
            age of 18 are not permitted to use or register for the Services.
          </p>
        </section>

        {/* Table of Contents */}
        <section id="toc" className="space-y-2.5">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">Table of Contents</h2>
          <ol className="list-decimal pl-5 space-y-1 text-orange-600 dark:text-orange-400 font-mono text-xs">
            <li><a href="#services" className="hover:underline">OUR SERVICES</a></li>
            <li><a href="#ip" className="hover:underline">INTELLECTUAL PROPERTY RIGHTS</a></li>
            <li><a href="#userreps" className="hover:underline">USER REPRESENTATIONS</a></li>
            <li><a href="#userreg" className="hover:underline">USER REGISTRATION</a></li>
            <li><a href="#prohibited" className="hover:underline">PROHIBITED ACTIVITIES</a></li>
            <li><a href="#ugc" className="hover:underline">USER GENERATED CONTRIBUTIONS</a></li>
            <li><a href="#license" className="hover:underline">CONTRIBUTION LICENSE</a></li>
            <li><a href="#sitemanage" className="hover:underline">SERVICES MANAGEMENT</a></li>
            <li><a href="#ppyes" className="hover:underline">PRIVACY POLICY</a></li>
            <li><a href="#copyrightyes" className="hover:underline">COPYRIGHT INFRINGEMENTS</a></li>
            <li><a href="#terms" className="hover:underline">TERM AND TERMINATION</a></li>
            <li><a href="#modifications" className="hover:underline">MODIFICATIONS AND INTERRUPTIONS</a></li>
            <li><a href="#law" className="hover:underline">GOVERNING LAW</a></li>
            <li><a href="#disputes" className="hover:underline">DISPUTE RESOLUTION</a></li>
            <li><a href="#corrections" className="hover:underline">CORRECTIONS</a></li>
            <li><a href="#disclaimer" className="hover:underline">DISCLAIMER</a></li>
            <li><a href="#liability" className="hover:underline">LIMITATIONS OF LIABILITY</a></li>
            <li><a href="#indemnification" className="hover:underline">INDEMNIFICATION</a></li>
            <li><a href="#userdata" className="hover:underline">USER DATA</a></li>
            <li><a href="#electronic" className="hover:underline">ELECTRONIC COMMUNICATIONS, TRANSACTIONS, AND SIGNATURES</a></li>
            <li><a href="#california" className="hover:underline">CALIFORNIA USERS AND RESIDENTS</a></li>
            <li><a href="#misc" className="hover:underline">MISCELLANEOUS</a></li>
            <li><a href="#contact" className="hover:underline">CONTACT US</a></li>
          </ol>
        </section>

        {/* 1 */}
        <section id="services" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">1. Our Services</h2>
          <p>
            The information provided when using the Services is not intended for distribution to or
            use by any person or entity in any jurisdiction or country where such distribution or
            use would be contrary to law or regulation or which would subject us to any
            registration requirement within such jurisdiction or country. Accordingly, those persons
            who choose to access the Services from other locations do so on their own initiative
            and are solely responsible for compliance with local laws, if and to the extent local
            laws are applicable.
          </p>
          <p>
            The Services are not tailored to comply with industry-specific regulations (Health
            Insurance Portability and Accountability Act (HIPAA), Federal Information Security
            Management Act (FISMA), etc.), so if your interactions would be subjected to such laws,
            you may not use the Services. You may not use the Services in a way that would violate
            the Gramm-Leach-Bliley Act (GLBA).
          </p>
        </section>

        {/* 2 */}
        <section id="ip" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">2. Intellectual Property Rights</h2>
          <h3 className="text-base font-medium text-zinc-900 dark:text-zinc-100">Our intellectual property</h3>
          <p>
            We are the owner or the licensee of all intellectual property rights in our Services,
            including all source code, databases, functionality, software, website designs, audio,
            video, text, photographs, and graphics in the Services (collectively, the
            "Content"), as well as the trademarks, service marks, and logos contained
            therein (the "Marks"). Our Content and Marks are protected by copyright and
            trademark laws and treaties around the world.
          </p>
          <p>
            The Content and Marks are provided in or through the Services "AS IS" for
            your personal, non-commercial use or internal business purpose only.
          </p>

          <h3 className="text-base font-medium text-zinc-900 dark:text-zinc-100 pt-1">Your use of our Services</h3>
          <p>
            Subject to your compliance with these Legal Terms, including the{' '}
            <a href="#prohibited" className="text-orange-600 dark:text-orange-400 hover:underline">
              Prohibited Activities
            </a>{' '}
            section below, we grant you a non-exclusive, non-transferable, revocable license to
            access the Services and download or print a copy of any portion of the Content to which
            you have properly gained access, solely for your personal, non-commercial use or
            internal business purpose.
          </p>
          <p>
            Except as set out in this section or elsewhere in our Legal Terms, no part of the
            Services and no Content or Marks may be copied, reproduced, aggregated, republished,
            uploaded, posted, publicly displayed, encoded, translated, transmitted, distributed,
            sold, licensed, or otherwise exploited for any commercial purpose whatsoever, without
            our express prior written permission. Requests may be sent to{' '}
            <a href="mailto:kyt.support@gmail.com" className="text-orange-600 dark:text-orange-400 hover:underline">
              kyt.support@gmail.com
            </a>
            .
          </p>

          <h3 className="text-base font-medium text-zinc-900 dark:text-zinc-100 pt-1">
            Your submissions and contributions
          </h3>
          <p>
            <strong className="text-zinc-900 dark:text-white">Submissions:</strong> By directly sending us any
            question, comment, suggestion, idea, feedback, or other information about the Services
            ("Submissions"), you agree to assign to us all intellectual property rights
            in such Submission.
          </p>
          <p>
            <strong className="text-zinc-900 dark:text-white">Contributions:</strong> The Services may invite you to
            contribute to message boards, online forums, and other functionality during which you
            may create, submit, post, display, or publish content and materials
            ("Contributions"). You understand that Contributions may be viewable by other
            users of the Services.
          </p>
          <p>
            <strong className="text-zinc-900 dark:text-white">We may remove or edit your Content:</strong> Although we
            have no obligation to monitor any Contributions, we shall have the right to remove or
            edit any Contributions at any time without notice if in our reasonable opinion we
            consider such Contributions harmful or in breach of these Legal Terms. If we remove or
            edit any such Contributions, we may also suspend or disable your account and report
            you to the authorities.
          </p>
        </section>

        {/* 3 */}
        <section id="userreps" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">3. User Representations</h2>
          <p>
            By using the Services, you represent and warrant that: (1) all registration information
            you submit will be true, accurate, current, and complete; (2) you will maintain the
            accuracy of such information; (3) you have the legal capacity and agree to comply with
            these Legal Terms; (4) you are not a minor in the jurisdiction in which you reside; (5)
            you will not access the Services through automated or non-human means, whether through
            a bot, script, or otherwise; (6) you will not use the Services for any illegal or
            unauthorized purpose; and (7) your use of the Services will not violate any applicable
            law or regulation.
          </p>
          <p>
            If you provide any information that is untrue, inaccurate, not current, or incomplete,
            we have the right to suspend or terminate your account and refuse any and all current
            or future use of the Services.
          </p>
        </section>

        {/* 4 */}
        <section id="userreg" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">4. User Registration</h2>
          <p>
            You may be required to register to use the Services. You agree to keep your account
            credentials confidential and will be responsible for all use of your account. We
            reserve the right to remove, reclaim, or change a username you select if we determine,
            in our sole discretion, that such username is inappropriate, obscene, or otherwise
            objectionable.
          </p>
        </section>

        {/* 5 */}
        <section id="prohibited" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">5. Prohibited Activities</h2>
          <p>
            You may not access or use the Services for any purpose other than that for which we
            make the Services available. The Services may not be used in connection with any
            commercial endeavors except those that are specifically endorsed or approved by us. As
            a user of the Services, you agree not to:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-zinc-600 dark:text-zinc-400">
            {PROHIBITED_ACTIVITIES.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        {/* 6 */}
        <section id="ugc" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">6. User Generated Contributions</h2>
          <p>
            Contributions may be viewable by other users of the Services and through third-party
            websites. As such, any Contributions you transmit may be treated as non-confidential
            and non-proprietary. When you create or make available any Contributions, you thereby
            represent and warrant that:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-zinc-600 dark:text-zinc-400">
            {UGC_REPRESENTATIONS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p>
            Any use of the Services in violation of the foregoing violates these Legal Terms and
            may result in, among other things, termination or suspension of your rights to use the
            Services.
          </p>
        </section>

        {/* 7 */}
        <section id="license" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">7. Contribution License</h2>
          <p>
            By posting your Contributions to any part of the Services, you automatically grant, and
            you represent and warrant that you have the right to grant, to us an unrestricted,
            unlimited, irrevocable, perpetual, non-exclusive, transferable, royalty-free, fully-paid,
            worldwide right and license to host, use, copy, reproduce, disclose, publish, archive,
            store, cache, publicly display, reformat, translate, excerpt (in whole or in part), and
            distribute such Contributions for any purpose, and to prepare derivative works of, or
            incorporate into other works, such Contributions.
          </p>
          <p>
            We do not assert any ownership over your Contributions. You retain full ownership of
            all of your Contributions and any intellectual property rights associated with them. We
            are not liable for any statements or representations in your Contributions provided by
            you in any area on the Services.
          </p>
          <p>
            We have the right, in our sole and absolute discretion, (1) to edit, redact, or
            otherwise change any Contributions; (2) to re-categorize any Contributions to place
            them in more appropriate locations on the Services; and (3) to pre-screen or delete any
            Contributions at any time and for any reason, without notice.
          </p>
        </section>

        {/* 8 */}
        <section id="sitemanage" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">8. Services Management</h2>
          <p>
            We reserve the right, but not the obligation, to: (1) monitor the Services for
            violations of these Legal Terms; (2) take appropriate legal action against anyone who,
            in our sole discretion, violates the law or these Legal Terms, including reporting such
            user to law enforcement authorities; (3) refuse, restrict access to, limit the
            availability of, or disable any of your Contributions; (4) remove or disable content
            that is burdensome to our systems; and (5) otherwise manage the Services in a manner
            designed to protect our rights and property and to facilitate proper functioning.
          </p>
        </section>

        {/* 9 */}
        <section id="ppyes" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">9. Privacy Policy</h2>
          <p>
            We care about data privacy and security. Please review our Privacy Policy:{' '}
            <Link href="/privacy" prefetch={false} className="text-orange-600 dark:text-orange-400 hover:underline">
              https://kyt.today/privacy
            </Link>
            . By using the Services, you agree to be bound by our Privacy Policy, which is
            incorporated into these Legal Terms. Please be advised the Services are operated from
            Singapore. If you access the Services from any other region of the world with laws
            governing personal data collection, use, or disclosure that differ from applicable laws
            in Singapore, then through your continued use of the Services, you expressly consent to
            have your data transferred to and processed in Singapore and by our cloud service
            providers.
          </p>
        </section>

        {/* 10 */}
        <section id="copyrightyes" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">10. Copyright Infringements</h2>
          <p>
            We respect the intellectual property rights of others. If you believe that any material
            available on or through the Services infringes upon any copyright you own or control,
            please immediately notify us at{' '}
            <a href="mailto:kyt.support@gmail.com" className="text-orange-600 dark:text-orange-400 hover:underline">
              kyt.support@gmail.com
            </a>
            . Pursuant to applicable law, you may be held liable for damages if you make material
            misrepresentations in a notification.
          </p>
        </section>

        {/* 11 */}
        <section id="terms" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">11. Term and Termination</h2>
          <p>
            These Legal Terms shall remain in full force and effect while you use the Services.
            WITHOUT LIMITING ANY OTHER PROVISION OF THESE LEGAL TERMS, WE RESERVE THE RIGHT TO, IN
            OUR SOLE DISCRETION AND WITHOUT NOTICE OR LIABILITY, DENY ACCESS TO AND USE OF THE
            SERVICES (INCLUDING BLOCKING CERTAIN IP ADDRESSES), TO ANY PERSON FOR ANY REASON OR FOR
            NO REASON. WE MAY TERMINATE YOUR USE OR PARTICIPATION IN THE SERVICES OR DELETE YOUR
            ACCOUNT AND ANY CONTENT OR INFORMATION THAT YOU POSTED AT ANY TIME, WITHOUT WARNING, IN
            OUR SOLE DISCRETION.
          </p>
          <p>
            If we terminate or suspend your account for any reason, you are prohibited from
            registering and creating a new account under your name, a fake or borrowed name, or the
            name of any third party.
          </p>
        </section>

        {/* 12 */}
        <section id="modifications" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
            12. Modifications and Interruptions
          </h2>
          <p>
            We reserve the right to change, modify, or remove the contents of the Services at any
            time or for any reason at our sole discretion without notice. We cannot guarantee the
            Services will be available at all times. We may experience hardware, software, or other
            problems or need to perform maintenance, resulting in interruptions, delays, or errors.
            You agree that we have no liability whatsoever for any loss, damage, or inconvenience
            caused by your inability to access or use the Services during any downtime or
            discontinuance.
          </p>
        </section>

        {/* 13 */}
        <section id="law" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">13. Governing Law</h2>
          <p>
            These Legal Terms shall be governed by and defined following the laws of Singapore. Kyt
            and yourself irrevocably consent that the courts of Singapore shall have exclusive
            jurisdiction to resolve any dispute which may arise in connection with these Legal
            Terms.
          </p>
        </section>

        {/* 14 */}
        <section id="disputes" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">14. Dispute Resolution</h2>
          <h3 className="text-base font-medium text-zinc-900 dark:text-zinc-100">Informal Negotiations</h3>
          <p>
            To expedite resolution and control the cost of any dispute, controversy, or claim
            related to these Legal Terms ("Dispute"), the Parties agree to first attempt
            to negotiate any Dispute informally for at least thirty (30) days before initiating
            arbitration. Such informal negotiations commence upon written notice from one Party to
            the other Party.
          </p>
          <h3 className="text-base font-medium text-zinc-900 dark:text-zinc-100 pt-1">Binding Arbitration</h3>
          <p>
            If the Parties are unable to resolve a Dispute through informal negotiation, the
            Dispute shall be finally resolved by arbitration in accordance with the United Nations
            Commission on International Trade Law (UNCITRAL) Arbitration Rules in force at the time
            of commencement. The number of arbitrators shall be one (1). The seat of arbitration
            shall be Singapore. The language of the proceedings shall be English. The governing law
            shall be the substantive law of Singapore.
          </p>
          <h3 className="text-base font-medium text-zinc-900 dark:text-zinc-100 pt-1">Restrictions</h3>
          <p>
            The Parties agree that any arbitration shall be limited to the Dispute between the
            Parties individually. To the full extent permitted by law, (a) no arbitration shall be
            joined with any other proceeding; (b) there is no right or authority for any Dispute to
            be arbitrated on a class-action basis; and (c) there is no right or authority for any
            Dispute to be brought in a purported representative capacity on behalf of the general
            public or any other persons.
          </p>
          <h3 className="text-base font-medium text-zinc-900 dark:text-zinc-100 pt-1">
            Exceptions to Informal Negotiations and Arbitration
          </h3>
          <p>
            The following Disputes are not subject to the above provisions concerning informal
            negotiations and binding arbitration: (a) Disputes seeking to enforce or protect
            intellectual property rights; (b) Disputes related to allegations of theft, piracy,
            invasion of privacy, or unauthorized use; and (c) any claim for injunctive relief.
          </p>
        </section>

        {/* 15 */}
        <section id="corrections" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">15. Corrections</h2>
          <p>
            There may be information on the Services that contains typographical errors,
            inaccuracies, or omissions. We reserve the right to correct any errors, inaccuracies,
            or omissions and to change or update the information on the Services at any time,
            without prior notice.
          </p>
        </section>

        {/* 16 */}
        <section id="disclaimer" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">16. Disclaimer</h2>
          <p>
            THE SERVICES ARE PROVIDED ON AN AS-IS AND AS-AVAILABLE BASIS. YOU AGREE THAT YOUR USE
            OF THE SERVICES WILL BE AT YOUR SOLE RISK. TO THE FULLEST EXTENT PERMITTED BY LAW, WE
            DISCLAIM ALL WARRANTIES, EXPRESS OR IMPLIED, IN CONNECTION WITH THE SERVICES AND YOUR
            USE THEREOF, INCLUDING, WITHOUT LIMITATION, THE IMPLIED WARRANTIES OF MERCHANTABILITY,
            FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT. WE ASSUME NO LIABILITY OR
            RESPONSIBILITY FOR ANY (1) ERRORS OR INACCURACIES OF CONTENT, (2) PERSONAL INJURY OR
            PROPERTY DAMAGE RESULTING FROM YOUR ACCESS TO AND USE OF THE SERVICES, (3) UNAUTHORIZED
            ACCESS TO OUR SERVERS OR PERSONAL INFORMATION STORED THEREIN, (4) INTERRUPTION OF
            TRANSMISSION, (5) BUGS OR VIRUSES TRANSMITTED BY ANY THIRD PARTY, OR (6) ERRORS OR
            OMISSIONS IN ANY CONTENT OR LOSS OR DAMAGE INCURRED AS A RESULT OF CONTENT POSTED OR
            MADE AVAILABLE VIA THE SERVICES.
          </p>
        </section>

        {/* 17 */}
        <section id="liability" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">17. Limitations of Liability</h2>
          <p>
            IN NO EVENT WILL WE OR OUR DIRECTORS, EMPLOYEES, OR AGENTS BE LIABLE TO YOU OR ANY
            THIRD PARTY FOR ANY DIRECT, INDIRECT, CONSEQUENTIAL, EXEMPLARY, INCIDENTAL, SPECIAL, OR
            PUNITIVE DAMAGES, INCLUDING LOST PROFIT, LOST REVENUE, LOSS OF DATA, OR OTHER DAMAGES
            ARISING FROM YOUR USE OF THE SERVICES, EVEN IF WE HAVE BEEN ADVISED OF THE POSSIBILITY
            OF SUCH DAMAGES. NOTWITHSTANDING ANYTHING TO THE CONTRARY CONTAINED HEREIN, OUR
            LIABILITY TO YOU FOR ANY CAUSE WHATSOEVER WILL AT ALL TIMES BE LIMITED TO THE AMOUNT
            PAID, IF ANY, BY YOU TO US DURING THE SIX (6) MONTH PERIOD PRIOR TO ANY CAUSE OF ACTION
            ARISING.
          </p>
        </section>

        {/* 18 */}
        <section id="indemnification" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">18. Indemnification</h2>
          <p>
            You agree to defend, indemnify, and hold us harmless, including our subsidiaries,
            affiliates, and all of our respective officers, agents, partners, and employees, from
            and against any loss, damage, liability, claim, or demand, including reasonable
            attorneys' fees and expenses, made by any third party due to or arising out of:
            (1) your Contributions; (2) use of the Services; (3) breach of these Legal Terms; (4)
            any breach of your representations and warranties; (5) your violation of the rights of
            a third party; or (6) any overt harmful act toward any other user of the Services.
          </p>
        </section>

        {/* 19 */}
        <section id="userdata" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">19. User Data</h2>
          <p>
            We will maintain certain data that you transmit to the Services for the purpose of
            managing the performance of the Services, as well as data relating to your use of the
            Services. Although we perform regular routine backups of data, you are solely
            responsible for all data that you transmit or that relates to any activity you have
            undertaken using the Services. You agree that we shall have no liability to you for any
            loss or corruption of any such data.
          </p>
        </section>

        {/* 20 */}
        <section id="electronic" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
            20. Electronic Communications, Transactions, and Signatures
          </h2>
          <p>
            Visiting the Services, sending us emails, and completing online forms constitute
            electronic communications. You consent to receive electronic communications, and you
            agree that all agreements, notices, disclosures, and other communications we provide to
            you electronically satisfy any legal requirement that such communication be in writing.
          </p>
        </section>

        {/* 21 */}
        <section id="california" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
            21. California Users and Residents
          </h2>
          <p>
            If any complaint with us is not satisfactorily resolved, you can contact the Complaint
            Assistance Unit of the Division of Consumer Services of the California Department of
            Consumer Affairs in writing at 1625 North Market Blvd., Suite N 112, Sacramento,
            California 95834 or by telephone at (800) 952-5210 or (916) 445-1254.
          </p>
        </section>

        {/* 22 */}
        <section id="misc" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">22. Miscellaneous</h2>
          <p>
            These Legal Terms and any policies or operating rules posted by us on the Services
            constitute the entire agreement and understanding between you and us. Our failure to
            exercise or enforce any right or provision of these Legal Terms shall not operate as a
            waiver of such right or provision. If any provision or part of a provision is
            determined to be unlawful, void, or unenforceable, that provision is deemed severable
            and does not affect the validity and enforceability of any remaining provisions.
          </p>
        </section>

        {/* 23 */}
        <section id="contact" className="space-y-3 pb-8">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">23. Contact Us</h2>
          <p>
            In order to resolve a complaint regarding the Services or to receive further
            information regarding use of the Services, please contact us at:
          </p>
          <p className="font-mono text-xs text-zinc-800 dark:text-zinc-200">
            Kyt
            <br />
            <a href="mailto:kyt.support@gmail.com" className="text-orange-600 dark:text-orange-400 hover:underline">
              kyt.support@gmail.com
            </a>
          </p>
        </section>
      </article>
    </div>
  )
}