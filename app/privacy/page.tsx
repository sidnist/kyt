import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import LogoMark from '@/components/LogoMark'

export const metadata: Metadata = {
  title: 'Privacy Policy - kyt',
  description: 'Privacy Notice for kyt (kyt.today).',
  alternates: {
    canonical: '/privacy',
  },
}

const US_CATEGORIES = [
  {
    category: 'A. Identifiers',
    examples:
      'Contact details, such as real name, alias, postal address, telephone or mobile contact number, unique personal identifier, online identifier, Internet Protocol address, email address, and account name',
    collected: 'YES',
  },
  {
    category: 'B. Personal information as defined in the California Customer Records statute',
    examples:
      'Name, contact information, education, employment, employment history, and financial information',
    collected: 'NO',
  },
  {
    category: 'C. Protected classification characteristics under state or federal law',
    examples:
      'Gender, age, date of birth, race and ethnicity, national origin, marital status, and other demographic data',
    collected: 'NO',
  },
  {
    category: 'D. Commercial information',
    examples:
      'Transaction information, purchase history, financial details, and payment information',
    collected: 'NO',
  },
  {
    category: 'E. Biometric information',
    examples: 'Fingerprints and voiceprints',
    collected: 'NO',
  },
  {
    category: 'F. Internet or other similar network activity',
    examples:
      'Browsing history, search history, online behavior, interest data, and interactions with our and other websites, applications, systems, and advertisements',
    collected: 'NO',
  },
  {
    category: 'G. Geolocation data',
    examples: 'Device location',
    collected: 'NO',
  },
  {
    category: 'H. Audio, electronic, sensory, or similar information',
    examples:
      'Images and audio, video or call recordings created in connection with our business activities',
    collected: 'NO',
  },
  {
    category: 'I. Professional or employment-related information',
    examples:
      'Business contact details in order to provide you our Services at a business level or job title, work history, and professional qualifications if you apply for a job with us',
    collected: 'NO',
  },
  {
    category: 'J. Education Information',
    examples: 'Student records and directory information',
    collected: 'NO',
  },
  {
    category: 'K. Inferences drawn from collected personal information',
    examples:
      'Inferences drawn from any of the collected personal information listed above to create a profile or summary about, for example, an individual’s preferences and characteristics',
    collected: 'NO',
  },
  {
    category: 'L. Sensitive personal Information',
    examples: '—',
    collected: 'NO',
  },
]

export default function PrivacyPage() {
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
            href="/terms"
            prefetch={false}
            className="hover:text-zinc-900 dark:hover:text-zinc-200 transition"
          >
            terms of service
          </Link>
        </div>
      </header>

      <article className="space-y-8 text-sm leading-relaxed">
        <div className="space-y-2">
          <h1 className="text-2xl md:text-3xl font-bold text-zinc-950 dark:text-white tracking-tight">
            Privacy Policy
          </h1>
          <p className="font-mono text-xs text-zinc-500">
            Last updated December 01, 2026
          </p>
        </div>

        <section className="space-y-3">
          <p>
            This Privacy Notice for <strong className="text-zinc-900 dark:text-white">Kyt</strong> (&quot;
            <strong className="text-zinc-900 dark:text-white">we</strong>,&quot; &quot;
            <strong className="text-zinc-900 dark:text-white">us</strong>,&quot; or &quot;
            <strong className="text-zinc-900 dark:text-white">our</strong>&quot;) describes how and why we might
            access, collect, store, use, and/or share (&quot;
            <strong className="text-zinc-900 dark:text-white">process</strong>&quot;) your personal information when
            you use our services (&quot;<strong className="text-zinc-900 dark:text-white">Services</strong>&quot;),
            including when you:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-zinc-700 dark:text-zinc-300">
            <li>
              Visit our website at{' '}
              <a
                href="https://kyt.today"
                className="text-orange-600 dark:text-orange-400 hover:underline"
              >
                kyt.today
              </a>{' '}
              or any website of ours that links to this Privacy Notice
            </li>
            <li>
              Engage with us in other related ways, including any marketing or events
            </li>
          </ul>
          <p>
            <strong className="text-zinc-900 dark:text-white">Questions or concerns?</strong> Reading this Privacy
            Notice will help you understand your privacy rights and choices. We are responsible
            for making decisions about how your personal information is processed. If you do not
            agree with our policies and practices, please do not use our Services. If you still
            have any questions or concerns, please contact us at{' '}
            <a
              href="mailto:kyt.support@gmail.com"
              className="text-orange-600 dark:text-orange-400 hover:underline"
            >
              kyt.support@gmail.com
            </a>
            .
          </p>
        </section>

        {/* Summary of Key Points */}
        <section className="rounded-2xl bg-white dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800/80 p-5 space-y-3">
          <h2 className="text-base font-semibold text-zinc-950 dark:text-white uppercase tracking-wide font-mono">
            Summary of Key Points
          </h2>
          <p className="italic text-zinc-600 dark:text-zinc-400">
            This summary provides key points from our Privacy Notice, but you can find out more
            details about any of these topics by clicking the link following each key point or by
            using our{' '}
            <a href="#toc" className="text-orange-600 dark:text-orange-400 hover:underline">
              table of contents
            </a>{' '}
            below.
          </p>
          <p>
            <strong className="text-zinc-900 dark:text-white">What personal information do we process?</strong> When
            you visit, use, or navigate our Services, we may process personal information
            depending on how you interact with us and the Services, the choices you make, and the
            products and features you use. Learn more about{' '}
            <a href="#personalinfo" className="text-orange-600 dark:text-orange-400 hover:underline">
              personal information you disclose to us
            </a>
            .
          </p>
          <p>
            <strong className="text-zinc-900 dark:text-white">
              Do we process any sensitive personal information?
            </strong>{' '}
            We do not process sensitive personal information.
          </p>
          <p>
            <strong className="text-zinc-900 dark:text-white">
              Do we collect any information from third parties?
            </strong>{' '}
            We do not collect any information from third parties.
          </p>
          <p>
            <strong className="text-zinc-900 dark:text-white">How do we process your information?</strong> We
            process your information to provide, improve, and administer our Services, communicate
            with you, for security and fraud prevention, and to comply with law. Learn more about{' '}
            <a href="#infouse" className="text-orange-600 dark:text-orange-400 hover:underline">
              how we process your information
            </a>
            .
          </p>
          <p>
            <strong className="text-zinc-900 dark:text-white">
              In what situations and with which parties do we share personal information?
            </strong>{' '}
            We may share information in specific situations and with specific third parties. Learn
            more about{' '}
            <a href="#whoshare" className="text-orange-600 dark:text-orange-400 hover:underline">
              when and with whom we share your personal information
            </a>
            .
          </p>
          <p>
            <strong className="text-zinc-900 dark:text-white">How do we keep your information safe?</strong> We have
            adequate organizational and technical processes and procedures in place to protect
            your personal information. However, no electronic transmission over the internet or
            information storage technology can be guaranteed to be 100% secure. Learn more about{' '}
            <a href="#infosafe" className="text-orange-600 dark:text-orange-400 hover:underline">
              how we keep your information safe
            </a>
            .
          </p>
          <p>
            <strong className="text-zinc-900 dark:text-white">What are your rights?</strong> Depending on where you
            are located geographically, the applicable privacy law may mean you have certain
            rights regarding your personal information. Learn more about{' '}
            <a href="#privacyrights" className="text-orange-600 dark:text-orange-400 hover:underline">
              your privacy rights
            </a>
            .
          </p>
          <p>
            <strong className="text-zinc-900 dark:text-white">How do you exercise your rights?</strong> The easiest
            way to exercise your rights is by contacting us at{' '}
            <a
              href="mailto:kyt.support@gmail.com"
              className="text-orange-600 dark:text-orange-400 hover:underline"
            >
              kyt.support@gmail.com
            </a>
            . We will consider and act upon any request in accordance with applicable data
            protection laws.
          </p>
        </section>

        {/* Table of Contents */}
        <section id="toc" className="space-y-2.5">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">Table of Contents</h2>
          <ol className="list-decimal pl-5 space-y-1 text-orange-600 dark:text-orange-400 font-mono text-xs">
            <li>
              <a href="#infocollect" className="hover:underline">
                WHAT INFORMATION DO WE COLLECT?
              </a>
            </li>
            <li>
              <a href="#infouse" className="hover:underline">
                HOW DO WE PROCESS YOUR INFORMATION?
              </a>
            </li>
            <li>
              <a href="#legalbases" className="hover:underline">
                WHAT LEGAL BASES DO WE RELY ON TO PROCESS YOUR PERSONAL INFORMATION?
              </a>
            </li>
            <li>
              <a href="#whoshare" className="hover:underline">
                WHEN AND WITH WHOM DO WE SHARE YOUR PERSONAL INFORMATION?
              </a>
            </li>
            <li>
              <a href="#sociallogins" className="hover:underline">
                HOW DO WE HANDLE YOUR SOCIAL LOGINS?
              </a>
            </li>
            <li>
              <a href="#inforetain" className="hover:underline">
                HOW LONG DO WE KEEP YOUR INFORMATION?
              </a>
            </li>
            <li>
              <a href="#infosafe" className="hover:underline">
                HOW DO WE KEEP YOUR INFORMATION SAFE?
              </a>
            </li>
            <li>
              <a href="#infominors" className="hover:underline">
                DO WE COLLECT INFORMATION FROM MINORS?
              </a>
            </li>
            <li>
              <a href="#privacyrights" className="hover:underline">
                WHAT ARE YOUR PRIVACY RIGHTS?
              </a>
            </li>
            <li>
              <a href="#DNT" className="hover:underline">
                CONTROLS FOR DO-NOT-TRACK FEATURES
              </a>
            </li>
            <li>
              <a href="#uslaws" className="hover:underline">
                DO UNITED STATES RESIDENTS HAVE SPECIFIC PRIVACY RIGHTS?
              </a>
            </li>
            <li>
              <a href="#policyupdates" className="hover:underline">
                DO WE MAKE UPDATES TO THIS NOTICE?
              </a>
            </li>
            <li>
              <a href="#contact" className="hover:underline">
                HOW CAN YOU CONTACT US ABOUT THIS NOTICE?
              </a>
            </li>
            <li>
              <a href="#request" className="hover:underline">
                HOW CAN YOU REVIEW, UPDATE, OR DELETE THE DATA WE COLLECT FROM YOU?
              </a>
            </li>
          </ol>
        </section>

        {/* 1 */}
        <section id="infocollect" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">1. What Information Do We Collect?</h2>
          <h3 id="personalinfo" className="text-base font-medium text-zinc-900 dark:text-zinc-100">
            Personal information you disclose to us
          </h3>
          <p className="italic text-zinc-600 dark:text-zinc-400">
            In Short: We collect personal information that you provide to us.
          </p>
          <p>
            We collect personal information that you voluntarily provide to us when you register
            on the Services, express an interest in obtaining information about us or our products
            and Services, when you participate in activities on the Services, or otherwise when
            you contact us.
          </p>
          <p>
            <strong className="text-zinc-900 dark:text-white">Personal Information Provided by You.</strong> The
            personal information we collect may include the following:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Email addresses</li>
          </ul>
          <p>
            <strong className="text-zinc-900 dark:text-white">Sensitive Information.</strong> We do not process
            sensitive information.
          </p>
          <p>
            <strong className="text-zinc-900 dark:text-white">Social Media Login Data.</strong> We may provide you
            with the option to register with us using your existing social media account details.
            If you choose to register in this way, we will collect certain profile information
            about you from the provider, as described in{' '}
            <a href="#sociallogins" className="text-orange-600 dark:text-orange-400 hover:underline">
              HOW DO WE HANDLE YOUR SOCIAL LOGINS?
            </a>{' '}
            below.
          </p>
          <p>
            All personal information that you provide to us must be true, complete, and accurate,
            and you must notify us of any changes to such personal information.
          </p>
          <h3 className="text-base font-medium text-zinc-900 dark:text-zinc-100 pt-1">Google API</h3>
          <p>
            Our use of information received from Google APIs will adhere to the{' '}
            <a
              href="https://developers.google.com/terms/api-services-user-data-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="text-orange-600 dark:text-orange-400 hover:underline"
            >
              Google API Services User Data Policy
            </a>
            , including the{' '}
            <a
              href="https://developers.google.com/terms/api-services-user-data-policy#limited-use"
              target="_blank"
              rel="noopener noreferrer"
              className="text-orange-600 dark:text-orange-400 hover:underline"
            >
              Limited Use requirements
            </a>
            .
          </p>
        </section>

        {/* 2 */}
        <section id="infouse" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
            2. How Do We Process Your Information?
          </h2>
          <p className="italic text-zinc-600 dark:text-zinc-400">
            In Short: We process your information to provide, improve, and administer our
            Services, communicate with you, for security and fraud prevention, and to comply with
            law. We may also process your information for other purposes only with your prior
            explicit consent.
          </p>
          <p>
            We process your personal information for a variety of reasons, depending on how you
            interact with our Services, including:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong className="text-zinc-900 dark:text-white">
                To facilitate account creation and authentication and otherwise manage user
                accounts.
              </strong>{' '}
              We may process your information so you can create and log in to your account, as
              well as keep your account in working order.
            </li>
            <li>
              <strong className="text-zinc-900 dark:text-white">
                To save or protect an individual&apos;s vital interest.
              </strong>{' '}
              We may process your information when necessary to save or protect an
              individual&apos;s vital interest, such as to prevent harm.
            </li>
          </ul>
        </section>

        {/* 3 */}
        <section id="legalbases" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
            3. What Legal Bases Do We Rely On to Process Your Information?
          </h2>
          <p className="italic text-zinc-600 dark:text-zinc-400">
            In Short: We only process your personal information when we believe it is necessary
            and we have a valid legal reason (i.e., legal basis) to do so under applicable law.
          </p>

          <p className="font-semibold text-zinc-900 dark:text-zinc-100 underline">
            If you are located in the EU or UK, this section applies to you.
          </p>
          <p>
            The General Data Protection Regulation (GDPR) and UK GDPR require us to explain the
            valid legal bases we rely on in order to process your personal information:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong className="text-zinc-900 dark:text-white">Consent.</strong> We may process your information if
              you have given us permission to use your personal information for a specific
              purpose. You can{' '}
              <a href="#withdrawconsent" className="text-orange-600 dark:text-orange-400 hover:underline">
                withdraw your consent
              </a>{' '}
              at any time.
            </li>
            <li>
              <strong className="text-zinc-900 dark:text-white">Legal Obligations.</strong> We may process your
              information where we believe it is necessary for compliance with our legal
              obligations.
            </li>
            <li>
              <strong className="text-zinc-900 dark:text-white">Vital Interests.</strong> We may process your
              information where we believe it is necessary to protect your vital interests or the
              vital interests of a third party.
            </li>
          </ul>

          <p className="font-semibold text-zinc-900 dark:text-zinc-100 underline pt-2">
            If you are located in Canada, this section applies to you.
          </p>
          <p>
            We may process your information if you have given us express or implied consent. You
            can{' '}
            <a href="#withdrawconsent" className="text-orange-600 dark:text-orange-400 hover:underline">
              withdraw your consent
            </a>{' '}
            at any time. In exceptional cases permitted under applicable Canadian law (such as
            fraud prevention, legal subpoenas, or vital safety interests), we may process
            information without consent.
          </p>
        </section>

        {/* 4 */}
        <section id="whoshare" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
            4. When and With Whom Do We Share Your Personal Information?
          </h2>
          <p className="italic text-zinc-600 dark:text-zinc-400">
            In Short: We may share information in specific situations described in this section.
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong className="text-zinc-900 dark:text-white">Business Transfers.</strong> We may share or transfer
              your information in connection with, or during negotiations of, any merger, sale of
              company assets, financing, or acquisition of all or a portion of our business to
              another company.
            </li>
          </ul>
        </section>

        {/* 5 */}
        <section id="sociallogins" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
            5. How Do We Handle Your Social Logins?
          </h2>
          <p className="italic text-zinc-600 dark:text-zinc-400">
            In Short: If you choose to register or log in to our Services using a third-party
            account, we may have access to certain information about you.
          </p>
          <p>
            Our Services offer you the ability to register and log in using your third-party
            account details (such as Google). Where you choose to do this, we receive certain
            profile information from your provider, which may include your name, email address,
            and profile picture.
          </p>
          <p>
            We will use the information we receive only for the purposes described in this Privacy
            Notice or otherwise made clear to you on the Services. We do not control, and are not
            responsible for, other uses of your personal information by your third-party provider.
          </p>
        </section>

        {/* 6 */}
        <section id="inforetain" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
            6. How Long Do We Keep Your Information?
          </h2>
          <p className="italic text-zinc-600 dark:text-zinc-400">
            In Short: We keep your information for as long as necessary to fulfill the purposes
            outlined in this Privacy Notice unless otherwise required by law.
          </p>
          <p>
            No purpose in this notice will require us keeping your personal information for longer
            than the period of time in which users have an account with us. When we have no
            ongoing legitimate business need to process your personal information, we will either
            delete or anonymize such information.
          </p>
          <p>
            Individually deleted posts are removed from the public board and your Private Vault
            immediately, may be retained privately for up to 14 days for safety and moderation
            review before permanent purge, and are permanently deleted immediately upon full
            account deletion.
          </p>
        </section>

        {/* 7 */}
        <section id="infosafe" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
            7. How Do We Keep Your Information Safe?
          </h2>
          <p className="italic text-zinc-600 dark:text-zinc-400">
            In Short: We aim to protect your personal information through a system of
            organizational and technical security measures.
          </p>
          <p>
            We have implemented appropriate and reasonable technical and organizational security
            measures designed to protect the security of any personal information we process.
            However, no electronic transmission over the Internet or information storage
            technology can be guaranteed to be 100% secure, so transmission of personal
            information to and from our Services is at your own risk.
          </p>
        </section>

        {/* 8 */}
        <section id="infominors" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
            8. Do We Collect Information From Minors?
          </h2>
          <p className="italic text-zinc-600 dark:text-zinc-400">
            In Short: We do not knowingly collect data from or market to children under 18 years
            of age or the equivalent age as specified by law in your jurisdiction.
          </p>
          <p>
            By using the Services, you represent that you are at least 18 (or the equivalent age
            in your jurisdiction) or that you are the parent or guardian of such a minor and
            consent to their use of the Services. If we learn that personal information from users
            under 18 has been collected, we will deactivate the account and promptly delete such
            data. If you become aware of any such data, please contact us at{' '}
            <a
              href="mailto:kyt.support@gmail.com"
              className="text-orange-600 dark:text-orange-400 hover:underline"
            >
              kyt.support@gmail.com
            </a>
            .
          </p>
        </section>

        {/* 9 */}
        <section id="privacyrights" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">9. What Are Your Privacy Rights?</h2>
          <p className="italic text-zinc-600 dark:text-zinc-400">
            In Short: Depending on your state of residence in the US or in regions such as the
            EEA, UK, Switzerland, and Canada, you have rights that allow you greater access to and
            control over your personal information.
          </p>
          <p>
            These rights may include the right to request access and obtain a copy of your
            personal information, request rectification or erasure, restrict processing, data
            portability, and not to be subject to solely automated decision-making. You may
            contact us at{' '}
            <a
              href="mailto:kyt.support@gmail.com"
              className="text-orange-600 dark:text-orange-400 hover:underline"
            >
              kyt.support@gmail.com
            </a>{' '}
            to exercise these rights.
          </p>
          <p>
            If you are located in the UK, you may also refer complaints to the Information
            Commissioner&apos;s Office (
            <a
              href="https://ico.org.uk/make-a-complaint"
              target="_blank"
              rel="noopener noreferrer"
              className="text-orange-600 dark:text-orange-400 hover:underline"
            >
              ico.org.uk/make-a-complaint
            </a>
            ). EEA residents may contact their{' '}
            <a
              href="https://ec.europa.eu/justice/data-protection/bodies/authorities/index_en.htm"
              target="_blank"
              rel="noopener noreferrer"
              className="text-orange-600 dark:text-orange-400 hover:underline"
            >
              Member State data protection authority
            </a>
            , and Swiss residents may contact the{' '}
            <a
              href="https://www.edoeb.admin.ch/edoeb/en/home.html"
              target="_blank"
              rel="noopener noreferrer"
              className="text-orange-600 dark:text-orange-400 hover:underline"
            >
              Federal Data Protection and Information Commissioner
            </a>
            .
          </p>
          <p id="withdrawconsent">
            <strong className="text-zinc-900 dark:text-white underline">Withdrawing your consent:</strong> If we are
            relying on your consent to process your personal information, you have the right to
            withdraw your consent at any time by contacting us.
          </p>
          <h3 className="text-base font-medium text-zinc-900 dark:text-zinc-100 pt-1">Account Information</h3>
          <p>
            You can review or terminate your account at any time by logging in to your account
            settings and deleting your account. Upon your request to terminate your account, we
            will deactivate or delete your account and information from our active databases,
            though we may retain limited information where necessary to prevent fraud, abuse, or
            comply with legal requirements.
          </p>
        </section>

        {/* 10 */}
        <section id="DNT" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
            10. Controls for Do-Not-Track Features
          </h2>
          <p>
            Most web browsers include a Do-Not-Track (&quot;DNT&quot;) feature. Because no uniform
            technology standard for recognizing and implementing DNT signals has been finalized,
            we do not currently respond to DNT browser signals.
          </p>
        </section>

        {/* 11 */}
        <section id="uslaws" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
            11. Do United States Residents Have Specific Privacy Rights?
          </h2>
          <p className="italic text-zinc-600 dark:text-zinc-400">
            In Short: Residents of California, Colorado, Connecticut, Delaware, Florida, Indiana,
            Iowa, Kentucky, Maryland, Minnesota, Montana, Nebraska, New Hampshire, New Jersey,
            Oregon, Rhode Island, Tennessee, Texas, Utah, or Virginia may have specific rights
            regarding their personal information.
          </p>

          <div className="overflow-x-auto rounded-xl border border-stone-200 dark:border-zinc-800">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F4F2EC] border-b border-stone-200 text-zinc-800 dark:bg-zinc-950 dark:border-zinc-800 dark:text-zinc-200 font-mono">
                  <th className="p-3 w-1/3">Category</th>
                  <th className="p-3 w-1/2">Examples</th>
                  <th className="p-3 text-center">Collected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 dark:divide-zinc-800/80">
                {US_CATEGORIES.map((row) => (
                  <tr key={row.category} className="bg-white dark:bg-[#09090B]">
                    <td className="p-3 font-medium text-zinc-900 dark:text-zinc-200 align-top">
                      {row.category}
                    </td>
                    <td className="p-3 text-zinc-600 dark:text-zinc-400 align-top">
                      {row.examples}
                    </td>
                    <td className="p-3 text-center font-mono align-top">
                      <span
                        className={
                          row.collected === 'YES'
                            ? 'text-orange-600 dark:text-orange-400 font-semibold'
                            : 'text-zinc-500'
                        }
                      >
                        {row.collected}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p>
            We retain Category A personal information for as long as the user has an account with
            us. We have not disclosed, sold, or shared any personal information to third parties
            for a business or commercial purpose in the preceding twelve (12) months, and we will
            not sell or share personal information in the future.
          </p>
          <p>
            To exercise your US state privacy rights (access, correction, deletion, portability,
            non-discrimination, or appeals), email us at{' '}
            <a
              href="mailto:kyt.support@gmail.com"
              className="text-orange-600 dark:text-orange-400 hover:underline"
            >
              kyt.support@gmail.com
            </a>
            .
          </p>
        </section>

        {/* 12 */}
        <section id="policyupdates" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
            12. Do We Make Updates to This Notice?
          </h2>
          <p>
            Yes, we will update this notice as necessary to stay compliant with relevant laws. The
            updated version will be indicated by an updated &quot;Last updated&quot; date at the
            top of this page.
          </p>
        </section>

        {/* 13 */}
        <section id="contact" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
            13. How Can You Contact Us About This Notice?
          </h2>
          <p>
            If you have questions or comments about this notice, you may email us at{' '}
            <a
              href="mailto:kyt.support@gmail.com"
              className="text-orange-600 dark:text-orange-400 hover:underline"
            >
              kyt.support@gmail.com
            </a>
            .
          </p>
        </section>

        {/* 14 */}
        <section id="request" className="space-y-3 pb-8">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
            14. How Can You Review, Update, or Delete the Data We Collect From You?
          </h2>
          <p>
            Based on the applicable laws of your country or state of residence, you may have the
            right to request access to the personal information we collect from you, correct
            inaccuracies, or delete your personal information. You can delete your account
            directly inside Settings, or email{' '}
            <a
              href="mailto:kyt.support@gmail.com"
              className="text-orange-600 dark:text-orange-400 hover:underline"
            >
              kyt.support@gmail.com
            </a>
            .
          </p>
        </section>
      </article>
    </div>
  )
}