import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  ArrowRight,
  User,
  Heart,
  Mail,
  Globe,
  ExternalLink,
  Copy,
  Check,
  Sparkles,
  Code2,
  Smartphone,
  Layers,
  ShoppingBag,
  CheckCircle2
} from 'lucide-react'
import { WhatsAppIcon } from './icons/WhatsAppIcon'
import { VodafoneCashIcon } from './icons/VodafoneCashIcon'
import { InstaPayIcon } from './icons/InstaPayIcon'
import { GitHubIcon, LinkedInIcon } from './icons/SocialIcons'
import developerAvatar from '../assets/developer-avatar.jpg'
import { toast } from '@/lib/toast'

interface AboutViewProps {
  onBack: () => void
}

export function AboutView({ onBack }: AboutViewProps): React.JSX.Element {
  // Key tracker for which item was copied for instant inline checkmark animation
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  // Safe external link opener via Electron shell
  const handleOpenExternal = async (url: string): Promise<void> => {
    try {
      if (window.api?.openExternal) {
        const res = await window.api.openExternal(url)
        if (!res.success && res.error) {
          toast.error(res.error, 'تعذر فتح الرابط')
        }
      } else {
        window.open(url, '_blank')
      }
    } catch (err) {
      console.error('Failed to open external URL:', err)
      toast.error('حدث خطأ أثناء محاولة فتح الرابط الخارجي', 'خطأ')
    }
  }

  // Copy to clipboard with instant visual feedback and toast notification
  const handleCopy = async (text: string, label: string, key: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      toast.success(`تم نسخ ${label} إلى الحافظة بنجاح`, 'تم النسخ')
      setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr))
      }, 2500)
    } catch (err) {
      console.error('Copy failed:', err)
      toast.error('تعذر نسخ النص إلى الحافظة', 'خطأ')
    }
  }

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* 1. Header & Navigation Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/70">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={onBack}
            className="gap-2 font-bold text-foreground hover:bg-accent border-border/80 shadow-2xs transition-all duration-200 hover:-translate-x-0.5"
            title="الرجوع إلى الصفحة السابقة"
          >
            <ArrowRight className="h-4 w-4 ml-0.5 text-primary" />
            <span>رجوع</span>
          </Button>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>دفتر الشكك</span>
            <span>/</span>
            <span className="text-foreground font-semibold">عن البرنامج والمطوّر</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge
            variant="outline"
            className="gap-1.5 py-1 px-3 bg-primary/5 text-primary border-primary/20"
          >
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span>برنامج مجاني 100% ومفتوح الاستخدام</span>
          </Badge>
        </div>
      </div>

      {/* Hero Intro Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border border-primary/20 p-6 sm:p-8">
        <div className="relative z-10 max-w-3xl space-y-2">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-primary/15 text-primary text-xs font-semibold">
            <User className="h-3.5 w-3.5" />
            <span>عن البرنامج والمطوّر</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            دفتر الشكك — صُمّم خصيصًا ليخدم أصحاب المحلات
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            أداة سهلة وسريعة لتسجيل حسابات الآجل والديون ومتابعة التحصيلات بدقة وراحة بال، بدون أي
            اشتراكات أو تعقيدات تقنية.
          </p>
        </div>
        <div className="absolute -left-10 -bottom-10 w-48 h-48 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* 2. Main Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Right Section: رسالة المطوّر وحلول الأعمال (7 columns on large screens) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Card: رسالة المطوّر والفكرة */}
          <Card className="rounded-2xl border-border/70 shadow-2xs hover:shadow-sm transition-all duration-300 overflow-hidden">
            <CardHeader className="pb-3 border-b border-border/40 bg-muted/20">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-primary/10 text-primary">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-lg font-bold text-foreground">
                    برنامج بسيط لإدارة ديون محلك، بدون تكلفة
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    الرؤية والهدف من وراء إنشاء تطبيق دفتر الشكك
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-5 space-y-4 text-sm leading-relaxed text-foreground/90">
              <div className="p-4 rounded-xl bg-primary/5 border border-primary/15 space-y-2">
                <p className="font-semibold text-primary text-base">أهلًا بيك!</p>
                <p>
                  أنا <strong className="text-foreground">محمد</strong>، مطوّر برمجيات، عملت
                  البرنامج ده علشان أساعد أصحاب المحلات على تسجيل ديون العملاء، ومتابعة المدفوعات
                  والمبالغ المتبقية بسهولة، بدل الاعتماد على الدفاتر والحسابات اليدوية.
                </p>
              </div>

              <p>
                هدفي إن كل صاحب محل يقدر يستخدم أداة بسيطة تساعده ينظّم حساباته ويوفّر وقته، من غير
                ما يتحمّل تكاليف إضافية.
              </p>

              <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-xs sm:text-sm font-semibold">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>البرنامج مجاني بالكامل، واستخدامه مش مشروط بأي دفع.</span>
              </div>
            </CardContent>
          </Card>

          {/* Card: محتاج برنامج مخصوص لشغلك؟ */}
          <Card className="rounded-2xl border-border/70 shadow-2xs hover:shadow-sm transition-all duration-300 overflow-hidden">
            <CardHeader className="pb-3 border-b border-border/40 bg-muted/20">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  <Code2 className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-lg font-bold text-foreground">
                    محتاج برنامج مخصوص لشغلك؟
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    حلول برمجية مخصصة تناسب أسلوب عملك وميزانيتك
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-5 space-y-4 text-sm leading-relaxed text-foreground/90">
              <p>
                لو بتفكر تطوّر شغلك باستخدام التكنولوجيا، أقدر أساعدك في تنفيذ حلول برمجية تناسب
                احتياجاتك، مثل:
              </p>

              {/* Service Pillars Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-card border border-border/60 hover:border-primary/40 transition-colors">
                  <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
                    <ShoppingBag className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-foreground">تصميم وتطوير المواقع والمتاجر</h4>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      مواقع إلكترونية سريعة ومتاجر للبيع أونلاين
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-card border border-border/60 hover:border-primary/40 transition-colors">
                  <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5">
                    <Smartphone className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-foreground">تطوير تطبيقات الموبايل</h4>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      تطبيقات Android و iOS حديثة وسلسة
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-card border border-border/60 hover:border-primary/40 transition-colors">
                  <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5">
                    <Layers className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-foreground">برامج مخصصة للمحلات والأعمال</h4>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      أنظمة كاشير، مخازن، وفواتير تفصيلية
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-card border border-border/60 hover:border-primary/40 transition-colors">
                  <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5">
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-foreground">أنظمة لتنظيم العمليات اليومية</h4>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      أتمتة الأعمال وحلول إدارة الموظفين
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-border/50">
                <p className="text-xs text-muted-foreground mb-3">
                  يسعدني أسمع فكرتك ونناقش إزاي ممكن نحولها لحل عملي يناسب شغلك وميزانيتك.
                </p>

                <Button
                  type="button"
                  onClick={() =>
                    handleOpenExternal(
                      'https://wa.me/201065712366?text=' +
                        encodeURIComponent(
                          'السلام عليكم يا بشمهندس محمد، بخصوص برنامج دفتر الشكك، كنت حابب أناقش فكرة برنامج مخصوص لشغلي...'
                        )
                    )
                  }
                  className="w-full sm:w-auto gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs hover:shadow-sm"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  <span>تواصل معي عبر واتساب لمناقشة فكرتك</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Left Section: بطاقة المطوّر والروابط (5 columns on large screens) */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="rounded-2xl border-border/70 shadow-2xs hover:shadow-sm transition-all duration-300 overflow-hidden">
            <CardHeader className="pb-4 text-center border-b border-border/40 bg-gradient-to-b from-primary/10 via-primary/5 to-transparent">
              {/* Profile Avatar with elegant gradient ring and online status */}
              <div className="relative mx-auto inline-block group">
                <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden p-1 bg-gradient-to-tr from-primary via-emerald-500 to-sky-400 shadow-md transition-all duration-300 group-hover:shadow-lg group-hover:scale-102">
                  <img
                    src={developerAvatar}
                    alt="صورة المطوّر محمد عبدالتواب"
                    className="w-full h-full rounded-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                {/* Active Indicator Badge */}
                <div
                  className="absolute bottom-1 right-2 flex items-center justify-center p-1 rounded-full bg-card border-2 border-card shadow-xs"
                  title="متاح للمشاريع الجديدة"
                >
                  <span className="relative flex h-3.5 w-3.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500" />
                  </span>
                </div>
              </div>

              {/* Developer Info */}
              <div className="mt-3 space-y-1">
                <h3 className="text-xl font-bold text-foreground">محمد عبدالتواب</h3>
                <p className="text-xs font-semibold text-primary tracking-wide">
                  Software Developer
                </p>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed mt-2 max-w-sm mx-auto px-2">
                أهتم بتطوير تطبيقات الويب والبرامج التي تحل مشكلات حقيقية وتساعد أصحاب الأعمال على
                العمل بكفاءة أكبر.
              </p>
            </CardHeader>

            <CardContent className="pt-4 space-y-2.5">
              <h4 className="text-xs font-bold text-muted-foreground px-1 mb-2">
                قنوات التواصل والمواقع المهنية:
              </h4>

              {/* WhatsApp Item */}
              <div className="flex items-center justify-between p-2.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/10 transition-colors">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-2 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                    <WhatsAppIcon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold text-muted-foreground block">واتساب</span>
                    <span className="text-xs font-bold text-foreground dir-ltr block select-all">
                      01065712366
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => handleCopy('01065712366', 'رقم الواتساب', 'whatsapp')}
                    className="h-8 px-2 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
                    title="نسخ رقم الواتساب"
                  >
                    {copiedKey === 'whatsapp' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() =>
                      handleOpenExternal(
                        'https://wa.me/201065712366?text=' +
                          encodeURIComponent('السلام عليكم يا بشمهندس محمد، بخصوص برنامج دفتر الشكك...')
                      )
                    }
                    className="h-8 px-2.5 text-xs font-semibold gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    <span>مراسلة</span>
                    <ExternalLink className="h-3 w-3" />
                  </Button>
                </div>
              </div>

              {/* Email Item */}
              <div className="flex items-center justify-between p-2.5 rounded-xl border border-border/60 bg-card hover:bg-accent/40 transition-colors">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-2 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 shrink-0">
                    <Mail className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold text-muted-foreground block">
                      البريد الإلكتروني
                    </span>
                    <span className="text-xs font-medium text-foreground truncate block dir-ltr select-all">
                      mohamedmohamedzidan0999@gmail.com
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      handleCopy(
                        'mohamedmohamedzidan0999@gmail.com',
                        'البريد الإلكتروني',
                        'email'
                      )
                    }
                    className="h-8 px-2 text-xs font-medium text-foreground hover:bg-accent"
                    title="نسخ البريد الإلكتروني"
                  >
                    {copiedKey === 'email' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      handleOpenExternal(
                        'mailto:mohamedmohamedzidan0999@gmail.com?subject=' +
                          encodeURIComponent('برنامج دفتر الشكك')
                      )
                    }
                    className="h-8 px-2.5 text-xs font-semibold gap-1 border-border"
                  >
                    <span>إرسال</span>
                    <ExternalLink className="h-3 w-3" />
                  </Button>
                </div>
              </div>

              {/* Portfolio Item */}
              <div className="flex items-center justify-between p-2.5 rounded-xl border border-border/60 bg-card hover:bg-accent/40 transition-colors">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shrink-0">
                    <Globe className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold text-muted-foreground block">
                      الموقع الشخصي / سابقة الأعمال
                    </span>
                    <span className="text-xs font-medium text-foreground truncate block dir-ltr">
                      mohamedabdeltawab.vercel.app
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      handleCopy(
                        'https://mohamedabdeltawab.vercel.app/',
                        'رابط الموقع الشخصي',
                        'portfolio'
                      )
                    }
                    className="h-8 px-2 text-xs font-medium text-foreground hover:bg-accent"
                    title="نسخ رابط الموقع"
                  >
                    {copiedKey === 'portfolio' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      handleOpenExternal('https://mohamedabdeltawab.vercel.app/')
                    }
                    className="h-8 px-2.5 text-xs font-semibold gap-1 border-border"
                  >
                    <span>زيارة</span>
                    <ExternalLink className="h-3 w-3" />
                  </Button>
                </div>
              </div>

              {/* GitHub Item */}
              <div className="flex items-center justify-between p-2.5 rounded-xl border border-border/60 bg-card hover:bg-accent/40 transition-colors">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-2 rounded-lg bg-slate-500/10 text-slate-700 dark:text-slate-300 shrink-0">
                    <GitHubIcon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold text-muted-foreground block">
                      حساب GitHub
                    </span>
                    <span className="text-xs font-medium text-foreground truncate block dir-ltr">
                      Mohamed08Abdeltawab
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      handleCopy(
                        'https://github.com/Mohamed08Abdeltawab',
                        'رابط GitHub',
                        'github'
                      )
                    }
                    className="h-8 px-2 text-xs font-medium text-foreground hover:bg-accent"
                    title="نسخ رابط GitHub"
                  >
                    {copiedKey === 'github' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      handleOpenExternal('https://github.com/Mohamed08Abdeltawab')
                    }
                    className="h-8 px-2.5 text-xs font-semibold gap-1 border-border"
                  >
                    <span>فتح</span>
                    <ExternalLink className="h-3 w-3" />
                  </Button>
                </div>
              </div>

              {/* LinkedIn Item */}
              <div className="flex items-center justify-between p-2.5 rounded-xl border border-border/60 bg-card hover:bg-accent/40 transition-colors">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-2 rounded-lg bg-blue-600/10 text-blue-600 dark:text-blue-400 shrink-0">
                    <LinkedInIcon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold text-muted-foreground block">
                      حساب LinkedIn
                    </span>
                    <span className="text-xs font-medium text-foreground truncate block dir-ltr">
                      mohamed-abdeltawab
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      handleCopy(
                        'https://www.linkedin.com/in/mohamed-abdeltawab-bb26aa316',
                        'رابط LinkedIn',
                        'linkedin'
                      )
                    }
                    className="h-8 px-2 text-xs font-medium text-foreground hover:bg-accent"
                    title="نسخ رابط LinkedIn"
                  >
                    {copiedKey === 'linkedin' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      handleOpenExternal(
                        'https://www.linkedin.com/in/mohamed-abdeltawab-bb26aa316'
                      )
                    }
                    className="h-8 px-2.5 text-xs font-semibold gap-1 border-border"
                  >
                    <span>فتح</span>
                    <ExternalLink className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* 3. Bottom Support Section: ساهم في استمرار التطوير */}
      <Card className="rounded-2xl border-primary/25 bg-gradient-to-br from-card via-card to-primary/5 shadow-xs hover:shadow-md transition-all duration-300 overflow-hidden">
        <CardHeader className="pb-3 border-b border-border/50">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
                <Heart className="h-6 w-6 fill-rose-500/20" />
              </div>
              <div>
                <CardTitle className="text-xl font-bold text-foreground">
                  دعمك يساعدني على الاستمرار
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  ساهم في تغطية تكاليف التطوير وإضافة ميزات وتحسينات جديدة باستمرار
                </p>
              </div>
            </div>

            <Badge
              variant="secondary"
              className="w-fit text-xs font-bold py-1.5 px-3 bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30"
            >
              قيمة الدعم المقترحة: 100 جنيه مرة واحدة
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="pt-5 space-y-6">
          <p className="text-sm text-foreground/90 leading-relaxed">
            لو البرنامج أفادك، وحابب تساهم في تطويره وتحسينه، تقدر تدعمني من خلال إحدى وسائل الدفع
            التالية:
          </p>

          {/* Payment Method Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Vodafone Cash Card */}
            <div className="p-4 rounded-2xl border border-red-500/25 bg-card hover:border-red-500/40 hover:shadow-xs transition-all duration-300 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-red-500/10 text-red-600">
                    <VodafoneCashIcon className="h-6 w-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-foreground">فودافون كاش</h4>
                    <span className="text-[11px] text-muted-foreground">Vodafone Cash</span>
                  </div>
                </div>
                <Badge variant="outline" className="text-[11px] border-red-500/30 text-red-600 dark:text-red-400">
                  تحويل كاش
                </Badge>
              </div>

              <div className="p-3 rounded-xl bg-muted/40 border border-border/50 flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] text-muted-foreground block font-medium">رقم المحفظة:</span>
                  <span className="text-base font-extrabold text-foreground dir-ltr block select-all">
                    01065712366
                  </span>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handleCopy('01065712366', 'رقم فودافون كاش', 'vodafone')}
                  className="h-8 px-3 text-xs font-bold gap-1.5 border-border hover:bg-accent text-foreground"
                >
                  {copiedKey === 'vodafone' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span>تم النسخ</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>نسخ الرقم</span>
                    </>
                  )}
                </Button>
              </div>

              <p className="text-[11px] text-muted-foreground">
                يمكنك التحويل من أي محفظة إلكترونية (فودافون، أورانج، اتصالات، وي، أو البنوك).
              </p>
            </div>

            {/* InstaPay Card */}
            <div className="p-4 rounded-2xl border border-purple-500/25 bg-card hover:border-purple-500/40 hover:shadow-xs transition-all duration-300 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600">
                    <InstaPayIcon className="h-6 w-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-foreground">انستاباي</h4>
                    <span className="text-[11px] text-muted-foreground">InstaPay Egypt</span>
                  </div>
                </div>
                <Badge variant="outline" className="text-[11px] border-purple-500/30 text-purple-600 dark:text-purple-400">
                  تحويل لحظي
                </Badge>
              </div>

              {/* InstaPay IPA Handle */}
              <div className="p-2.5 rounded-xl bg-muted/40 border border-border/50 flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] text-muted-foreground block font-medium">اسم الحساب (IPA Username):</span>
                  <span className="text-xs font-extrabold text-purple-700 dark:text-purple-300 dir-ltr block select-all">
                    medo07h@instapay
                  </span>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handleCopy('medo07h@instapay', 'عنوان انستاباي', 'instapay_user')}
                  className="h-7 px-2.5 text-xs font-bold gap-1 border-border hover:bg-accent text-foreground"
                >
                  {copiedKey === 'instapay_user' ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-600" />
                      <span>تم</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>نسخ</span>
                    </>
                  )}
                </Button>
              </div>

              {/* InstaPay Phone Number */}
              <div className="p-2.5 rounded-xl bg-muted/40 border border-border/50 flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] text-muted-foreground block font-medium">رقم الهاتف المسجل:</span>
                  <span className="text-xs font-extrabold text-foreground dir-ltr block select-all">
                    01065712366
                  </span>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handleCopy('01065712366', 'رقم هاتف انستاباي', 'instapay_phone')}
                  className="h-7 px-2.5 text-xs font-bold gap-1 border-border hover:bg-accent text-foreground"
                >
                  {copiedKey === 'instapay_phone' ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-600" />
                      <span>تم</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>نسخ</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

          {/* Footer Note */}
          <div className="p-4 rounded-xl bg-muted/30 border border-border/50 text-center space-y-1">
            <p className="text-xs sm:text-sm font-semibold text-foreground">
              الدعم اختياري تمامًا، والبرنامج سيظل مجانيًا سواء قررت الدعم أو لم تقرر.
            </p>
            <p className="text-xs text-muted-foreground">
              شكرًا لاستخدامك البرنامج وثقتك فيه.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default AboutView
