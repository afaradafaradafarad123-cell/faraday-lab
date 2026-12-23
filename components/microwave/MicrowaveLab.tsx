'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'

/**
 * Microwave Q1 lab — illustrative model only.
 * Throughput numbers are a teaching model, NOT measured results.
 * Real values must come from iperf3 runs (see method section).
 */
export function throughputOff(distanceM: number): number {
  // Smooth distance decay for a 2.4 GHz link (illustrative).
  return 140 / (1 + 0.16 * Math.pow(Math.max(distanceM - 1, 0), 1.35))
}
export function throughputOn(distanceM: number): number {
  // Microwave interference hurts most at short range in this model.
  const factor = Math.min(0.88, 0.32 + 0.055 * distanceM)
  return throughputOff(distanceM) * factor
}

const SOURCES = [
  {
    title: 'Ambient Interference Effects in Wi-Fi Networks',
    by: 'Mahanti et al. — University of Waterloo',
    url: 'https://cs.uwaterloo.ca/~brecht/courses/856/readings/interference/Interference-Aniket-Networking2010.pdf',
  },
  {
    title: 'Stochastic Modeling of Microwave Oven Interference in WLANs',
    by: 'Nassar, Lin & Evans — University of Texas at Austin',
    url: 'http://users.ece.utexas.edu/~bevans/papers/2011/microwave/WiFiInterferenceICC2011Paper.pdf',
  },
  {
    title: 'Invoking iperf3 — iperf3 documentation',
    by: 'ESnet',
    url: 'https://software.es.net/iperf/invoking.html',
  },
  {
    title: 'Microwave Ovens',
    by: 'U.S. Food & Drug Administration (FDA)',
    url: 'https://www.fda.gov/radiation-emitting-products/resources-you-radiation-emitting-products/microwave-ovens',
  },
]

function box(
  w: number, h: number, d: number, color: number,
  x = 0, y = 0, z = 0, rough = 0.6,
): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.15 }),
  )
  m.position.set(x, y, z)
  m.castShadow = true
  m.receiveShadow = true
  return m
}

export default function MicrowaveLab() {
  const mountRef = useRef<HTMLDivElement>(null)
  const stateRef = useRef({ distance: 3, on: false })
  const [distance, setDistance] = useState(3)
  const [on, setOn] = useState(false)
  stateRef.current = { distance, on }

  const off = throughputOff(distance)
  const onVal = throughputOn(distance)
  const current = on ? onVal : off
  const loss = Math.round((1 - onVal / off) * 100)

  const chart = useMemo(() => {
    const pts = (fn: (d: number) => number) =>
      Array.from({ length: 37 }, (_, i) => {
        const d = 1 + i * 0.25
        return `${((d - 1) / 9) * 100},${100 - (fn(d) / 150) * 100}`
      }).join(' ')
    return { off: pts(throughputOff), on: pts(throughputOn) }
  }, [])
  const markerX = ((distance - 1) / 9) * 100

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x0b1026)
    scene.fog = new THREE.Fog(0x0b1026, 18, 34)
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100)

    scene.add(new THREE.AmbientLight(0xffffff, 0.55))
    const sun = new THREE.DirectionalLight(0xffffff, 1.6)
    sun.position.set(6, 10, 6)
    sun.castShadow = true
    scene.add(sun)
    const glow = new THREE.PointLight(0xffa726, 0, 6)
    scene.add(glow)

    // Floor + back wall
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 16),
      new THREE.MeshStandardMaterial({ color: 0x1a2148, roughness: 0.9 }),
    )
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    scene.add(floor)
    const grid = new THREE.GridHelper(28, 28, 0x3d4a8a, 0x27306b)
    grid.position.y = 0.01
    scene.add(grid)
    scene.add(box(30, 7, 0.2, 0x141b3d, 0, 3.5, -4.2, 0.95))

    // ---- Router (fixed, left) ----
    const router = new THREE.Group()
    router.position.set(-5.2, 0, 0)
    router.add(box(1.5, 0.18, 1.0, 0x22263a, 0, 0.75, 0))
    router.add(box(0.12, 0.66, 0.12, 0x11131f, -0.55, 0.33, 0.3))
    router.add(box(0.12, 0.66, 0.12, 0x11131f, 0.55, 0.33, 0.3))
    router.add(box(0.12, 0.66, 0.12, 0x11131f, -0.55, 0.33, -0.3))
    router.add(box(0.12, 0.66, 0.12, 0x11131f, 0.55, 0.33, -0.3))
    const antennaMat = new THREE.MeshStandardMaterial({ color: 0x2e3350, roughness: 0.4 })
    ;[-0.55, 0, 0.55].forEach((x) => {
      const a = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.15, 10), antennaMat)
      a.position.set(x, 1.4, -0.38)
      a.rotation.z = x * 0.35
      a.castShadow = true
      router.add(a)
      const tip = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 12, 12),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.4 }),
      )
      tip.position.set(x - Math.sin(x * 0.35) * 0.55, 1.98, -0.38)
      router.add(tip)
    })
    const led = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 2 }),
    )
    led.position.set(0.45, 0.86, 0.52)
    router.add(led)
    scene.add(router)

    // ---- Microwave oven (fixed, middle) built from primitives ----
    const oven = new THREE.Group()
    oven.position.set(-1.6, 0, -1.7)
    oven.add(box(2.5, 0.16, 1.7, 0x3a3f52, 0, 0.08, 0)) // plinth
    oven.add(box(2.5, 1.55, 1.7, 0x565d78, 0, 0.95, 0, 0.35)) // body
    oven.add(box(2.56, 0.1, 1.76, 0x2c3044, 0, 1.78, 0)) // top trim
    // Door frame + dark window
    oven.add(box(1.72, 1.32, 0.08, 0x1d2030, -0.3, 0.98, 0.87))
    const winMat = new THREE.MeshStandardMaterial({
      color: 0x0a0d18, roughness: 0.15, metalness: 0.4,
      emissive: 0xff8f00, emissiveIntensity: 0,
    })
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.05, 0.04), winMat)
    win.position.set(-0.3, 0.98, 0.92)
    oven.add(win)
    // Turntable + cup inside (visible through glow)
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.05, 24),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3 }),
    )
    plate.position.set(-0.3, 0.62, 0.55)
    oven.add(plate)
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.12, 0.3, 16),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }),
    )
    cup.position.set(-0.3, 0.8, 0.55)
    oven.add(cup)
    // Handle
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 1.15, 10),
      new THREE.MeshStandardMaterial({ color: 0xd7dce8, roughness: 0.25, metalness: 0.7 }),
    )
    handle.position.set(0.62, 0.98, 0.98)
    oven.add(handle)
    // Control panel: display + dial + buttons
    oven.add(box(0.52, 1.32, 0.06, 0x23273c, 0.95, 0.98, 0.87))
    const dispMat = new THREE.MeshStandardMaterial({
      color: 0x06130c, emissive: 0x22c55e, emissiveIntensity: 0.25,
    })
    const disp = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.03), dispMat)
    disp.position.set(0.95, 1.42, 0.91)
    oven.add(disp)
    const dial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.08, 20),
      new THREE.MeshStandardMaterial({ color: 0x9aa3ba, roughness: 0.3, metalness: 0.6 }),
    )
    dial.rotation.x = Math.PI / 2
    dial.position.set(0.95, 1.02, 0.92)
    oven.add(dial)
    ;[0.72, 0.55, 0.38].forEach((y) => oven.add(box(0.36, 0.09, 0.03, 0x39405e, 0.95, y, 0.91)))
    scene.add(oven)
    glow.position.set(-1.9, 1.1, -0.4)

    // ---- Laptop (moves with distance) ----
    const laptop = new THREE.Group()
    laptop.add(box(1.25, 0.07, 0.9, 0x2a2f47, 0, 0.62, 0, 0.35))
    laptop.add(box(1.05, 0.02, 0.62, 0x171b2e, 0, 0.665, 0.05))
    const screenPivot = new THREE.Group()
    screenPivot.position.set(0, 0.66, -0.44)
    screenPivot.rotation.x = -0.32
    const lid = box(1.25, 0.85, 0.05, 0x2a2f47, 0, 0.42, 0, 0.35)
    screenPivot.add(lid)
    const scrMat = new THREE.MeshStandardMaterial({
      color: 0x0e2a4a, emissive: 0x1d6fd1, emissiveIntensity: 0.9,
    })
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.7), scrMat)
    scr.position.set(0, 0.42, 0.03)
    screenPivot.add(scr)
    laptop.add(screenPivot)
    // little table
    laptop.add(box(1.6, 0.08, 1.2, 0x3b2f4f, 0, 0.55, 0))
    ;[[-0.7, -0.5], [0.7, -0.5], [-0.7, 0.5], [0.7, 0.5]].forEach(([x, z]) =>
      laptop.add(box(0.09, 0.55, 0.09, 0x241c33, x, 0.27, z)),
    )
    scene.add(laptop)

    // ---- Waves: expanding rings from router ----
    const rings: THREE.Mesh[] = []
    for (let i = 0; i < 5; i++) {
      const r = new THREE.Mesh(
        new THREE.RingGeometry(0.96, 1, 48),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8, transparent: true, opacity: 0.5,
          side: THREE.DoubleSide, depthWrite: false,
        }),
      )
      r.rotation.x = -Math.PI / 2
      r.position.set(-5.2, 1.0, 0)
      scene.add(r)
      rings.push(r)
    }
    // Interference rings from oven (red/orange, only when on)
    const noise: THREE.Mesh[] = []
    for (let i = 0; i < 4; i++) {
      const r = new THREE.Mesh(
        new THREE.RingGeometry(0.93, 1, 40),
        new THREE.MeshBasicMaterial({
          color: 0xfb923c, transparent: true, opacity: 0,
          side: THREE.DoubleSide, depthWrite: false,
        }),
      )
      r.rotation.x = -Math.PI / 2
      r.position.set(-1.6, 1.2, -1.7)
      scene.add(r)
      noise.push(r)
    }
    // Signal beam router -> laptop
    const beamGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(), new THREE.Vector3(),
    ])
    const beamMat = new THREE.LineBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.85 })
    scene.add(new THREE.Line(beamGeo, beamMat))

    // Simple drag orbit
    let theta = 0.5, phi = 0.95, dragging = false, px = 0, py = 0
    const el = renderer.domElement
    el.style.touchAction = 'none'
    el.style.cursor = 'grab'
    const down = (e: PointerEvent) => { dragging = true; px = e.clientX; py = e.clientY }
    const move = (e: PointerEvent) => {
      if (!dragging) return
      theta -= (e.clientX - px) * 0.005
      phi = Math.min(1.35, Math.max(0.35, phi - (e.clientY - py) * 0.005))
      px = e.clientX; py = e.clientY
    }
    const up = () => { dragging = false }
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)

    const resize = () => {
      const w = mount.clientWidth || 640
      const h = Math.max(320, Math.min(520, w * 0.62))
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    resize()
    window.addEventListener('resize', resize)

    const clock = new THREE.Clock()
    let raf = 0
    const animate = () => {
      raf = requestAnimationFrame(animate)
      const t = clock.getElapsedTime()
      const { distance: d, on: isOn } = stateRef.current
      // Map 1..10 m to scene x: router at -5.2, laptop -3.9 .. +5.4
      const lx = -5.2 + 1.3 + ((d - 1) / 9) * 9.3
      laptop.position.x += (lx - laptop.position.x) * 0.08
      laptop.position.z = 0.4

      rings.forEach((r, i) => {
        const p = ((t * 0.45 + i / rings.length) % 1)
        const s = 0.4 + p * (2 + d * 0.85)
        r.scale.set(s, s, 1)
        ;(r.material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - p)
      })
      noise.forEach((r, i) => {
        const p = ((t * 0.9 + i / noise.length) % 1)
        const s = 0.5 + p * 5.5
        r.scale.set(s, s, 1)
        ;(r.material as THREE.MeshBasicMaterial).opacity = isOn ? 0.6 * (1 - p) : 0
      })

      winMat.emissiveIntensity += ((isOn ? 1.5 : 0) - winMat.emissiveIntensity) * 0.1
      dispMat.emissiveIntensity = isOn ? 1.6 : 0.25
      glow.intensity += ((isOn ? 14 : 0) - glow.intensity) * 0.1
      if (isOn) plate.rotation.y += 0.03
      led.material = led.material // keep LED steady

      const pos = beamGeo.attributes.position as THREE.BufferAttribute
      pos.setXYZ(0, -5.2, 1.9, -0.38)
      pos.setXYZ(1, laptop.position.x, 1.25, 0.2)
      pos.needsUpdate = true
      const tp = isOn ? throughputOn(d) : throughputOff(d)
      beamMat.color.setHSL(Math.max(0, Math.min(0.36, (tp / 140) * 0.36)), 0.85, 0.55)
      scrMat.emissiveIntensity = 0.35 + (tp / 140) * 0.9

      const R = 13.5
      camera.position.set(
        Math.sin(theta) * Math.sin(phi) * R,
        Math.cos(phi) * R + 1.2,
        Math.cos(theta) * Math.sin(phi) * R,
      )
      camera.lookAt(0, 0.8, -0.4)
      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      el.removeEventListener('pointerdown', down)
      renderer.dispose()
      mount.removeChild(el)
    }
  }, [])

  return (
    <main dir="rtl" style={{ maxWidth: 980, margin: '0 auto', padding: '20px 16px 48px', color: '#e7ebff' }}>
      <p style={{ color: '#93a4e8', margin: 0 }}>Abdelrahman Hesham · مختبر الفيزياء</p>
      <h1 style={{ margin: '6px 0 8px', fontSize: 30 }}>
        المسافة والميكروويف وتدفق بيانات Wi-Fi
      </h1>
      <p style={{ lineHeight: 1.9, color: '#c3cbF5' }}>
        سؤال البحث: كيف تؤثر المسافة بين الراوتر والكمبيوتر المحمول على معدل تدفق البيانات
        (Throughput) في شبكة 2.4 جيجاهرتز أثناء إيقاف وتشغيل فرن الميكروويف؟
      </p>
      <p style={{
        background: '#3a2b12', border: '1px solid #b45309', borderRadius: 12,
        padding: '10px 14px', lineHeight: 1.8,
      }}>
        ⚠️ الأرقام والرسم هنا <b>توضيحية تعليمية فقط وليست قياسات حقيقية</b> —
        القيم الحقيقية تأتي من قياسات iperf3 الفعلية.
      </p>

      <div ref={mountRef} style={{
        borderRadius: 18, overflow: 'hidden', border: '1px solid #2b3568',
        background: '#0b1026', minHeight: 320,
      }} />
      <p style={{ color: '#93a4e8', fontSize: 13 }}>اسحب المشهد لتدوير الكاميرا.</p>

      <section style={{
        display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))',
        marginTop: 8,
      }}>
        <div style={{ background: '#121838', border: '1px solid #2b3568', borderRadius: 16, padding: 16 }}>
          <label htmlFor="dist" style={{ display: 'block', marginBottom: 8 }}>
            المسافة بين الراوتر واللابتوب: <b dir="ltr">{distance.toFixed(1)} m</b>
          </label>
          <input
            id="dist" type="range" min={1} max={10} step={0.5} value={distance}
            onChange={(e) => setDistance(Number(e.target.value))}
            style={{ width: '100%' }}
          />
          <button
            onClick={() => setOn(!on)}
            style={{
              marginTop: 14, width: '100%', padding: '12px 16px', borderRadius: 12,
              border: 'none', cursor: 'pointer', fontSize: 17, fontWeight: 700,
              background: on ? '#dc2626' : '#16a34a', color: '#fff',
            }}
          >
            {on ? '⏹ إيقاف الميكروويف' : '▶ تشغيل الميكروويف'}
          </button>
          <p style={{ margin: '10px 0 0', color: on ? '#fdba74' : '#93a4e8' }}>
            حالة الميكروويف الآن: <b>{on ? 'يعمل — تداخل في نطاق 2.4 GHz' : 'متوقف'}</b>
          </p>
        </div>

        <div style={{ background: '#121838', border: '1px solid #2b3568', borderRadius: 16, padding: 16 }}>
          <p style={{ margin: '0 0 6px', color: '#93a4e8' }}>معدل التدفق التوضيحي الآن</p>
          <p style={{ margin: 0, fontSize: 38, fontWeight: 800 }} dir="ltr">
            {current.toFixed(0)} <span style={{ fontSize: 16 }}>Mbit/s</span>
          </p>
          <p style={{ lineHeight: 1.9, margin: '8px 0 0' }}>
            الميكروويف متوقف: <b dir="ltr">{off.toFixed(0)} Mbit/s</b><br />
            الميكروويف يعمل: <b dir="ltr">{onVal.toFixed(0)} Mbit/s</b><br />
            نسبة الانخفاض التوضيحية: <b dir="ltr">{loss}%</b>
          </p>
        </div>
      </section>

      <section style={{ background: '#121838', border: '1px solid #2b3568', borderRadius: 16, padding: 16, marginTop: 14 }}>
        <h2 style={{ marginTop: 0, fontSize: 20 }}>منحنى التدفق مقابل المسافة (توضيحي)</h2>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ width: '100%', height: 220, direction: 'ltr' }}>
          {[0, 25, 50, 75, 100].map((y) => (
            <line key={y} x1={0} x2={100} y1={y} y2={y} stroke="#2b3568" strokeWidth={0.3} />
          ))}
          <polyline points={chart.off} fill="none" stroke="#4ade80" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
          <polyline points={chart.on} fill="none" stroke="#fb923c" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
          <line x1={markerX} x2={markerX} y1={0} y2={100} stroke="#e7ebff" strokeWidth={0.4} strokeDasharray="2 2" />
        </svg>
        <p style={{ margin: '6px 0 0', lineHeight: 1.9 }}>
          <span style={{ color: '#4ade80' }}>—</span> الميكروويف متوقف&nbsp;&nbsp;
          <span style={{ color: '#fb923c' }}>—</span> الميكروويف يعمل&nbsp;&nbsp;
          المحور الأفقي: المسافة 1–10 m · الرأسي: التدفق Mbit/s (نموذج توضيحي، ليس قياسًا)
        </p>
      </section>

      <section style={{ lineHeight: 2, marginTop: 22 }}>
        <h2 style={{ fontSize: 22 }}>لماذا يتداخل الميكروويف مع Wi-Fi؟</h2>
        <p>
          فرن الميكروويف يعمل حول تردد 2.45 جيجاهرتز، وهو داخل نطاق 2.4 جيجاهرتز الذي تستخدمه
          شبكات Wi-Fi. ورغم أن الفرن مصمم لحبس الموجات داخله، فإن كمية صغيرة تتسرب منه، فتصل إلى
          مستقبل اللابتوب كضوضاء ترفع مستوى التداخل وتجعل الشبكة تعيد إرسال الحزم أو تخفض سرعة
          الإرسال، فينخفض معدل تدفق البيانات الفعلي. وكلما ابتعد اللابتوب عن الراوتر ضعفت إشارة
          Wi-Fi نفسها، فيصبح أثر أي تداخل أوضح نسبيًا.
        </p>
        <h2 style={{ fontSize: 22 }}>طريقة القياس الحقيقية بـ iperf3</h2>
        <ol style={{ paddingInlineStart: 22 }}>
          <li>وصّل جهازًا ثابتًا بالراوتر بسلك، وشغّل عليه خادم iperf3 بالأمر <code dir="ltr">iperf3 -s</code>.</li>
          <li>على اللابتوب المتصل بشبكة 2.4 GHz شغّل العميل <code dir="ltr">iperf3 -c &lt;server-ip&gt; -t 30</code> وسجّل معدل التدفق.</li>
          <li>كرّر القياس عند كل مسافة (مثلًا 1، 3، 5، 7، 10 أمتار) مرة والميكروويف متوقف ومرة وهو يعمل، مع تثبيت بقية العوامل.</li>
          <li>كرّر كل قياس عدة مرات وخذ المتوسط، ثم قارن المنحنيين الحقيقيين بمنحنى هذا النموذج التوضيحي.</li>
        </ol>
        <h2 style={{ fontSize: 22 }}>المصادر</h2>
        <ul style={{ paddingInlineStart: 22 }}>
          {SOURCES.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noreferrer" style={{ color: '#7dd3fc' }} dir="ltr">
                {s.title}
              </a>{' '}
              — {s.by}
            </li>
          ))}
        </ul>
        <p style={{ marginTop: 18 }}>
          <a href="../" style={{ color: '#7dd3fc' }}>← مختبر قفص فاراداي ورقائق الألومنيوم (السؤال السابق)</a>
        </p>
      </section>
    </main>
  )
}
