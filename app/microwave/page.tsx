import type { Metadata } from 'next'
import MicrowaveLab from '@/components/microwave/MicrowaveLab'

export const metadata: Metadata = {
  title: 'المسافة والميكروويف وتدفق بيانات Wi-Fi — مختبر فيزياء عبدالرحمن هشام',
  description:
    'محاكاة ثلاثية الأبعاد توضيحية: كيف تؤثر المسافة بين الراوتر واللابتوب وتشغيل فرن الميكروويف على معدل تدفق البيانات في شبكة 2.4 جيجاهرتز، مع طريقة القياس الحقيقية بـ iperf3.',
}

export default function Page() {
  return <MicrowaveLab />
}
