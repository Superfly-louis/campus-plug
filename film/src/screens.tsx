import {
  ArrowRight,
  Bell,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  House,
  Laptop,
  MessageCircle,
  Minus,
  Plus,
  Search,
  Shirt,
  Sparkles,
  User,
  Utensils,
  type LucideIcon,
} from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { Img, staticFile } from 'remotion';

import { c, font } from './brand';
import { cue } from './cues';
import { easeInOut, easeOut, expoOut, mix, overshoot, press, ring, seg } from './motion';

/**
 * The app's own screens in white mode, laid out in points on a 393 x 857 phone.
 * Sizes, spacing and colours come from src/constants/theme.ts and the components
 * named above each screen. Shops, products and prices are samples.
 */
export const SCREEN = { width: 393, height: 857 } as const;
const PAD = 20;

const type = {
  hero: { fontFamily: font.jakarta, fontWeight: 800, fontSize: 34, lineHeight: '40px', color: c.text },
  h1: { fontFamily: font.jakarta, fontWeight: 700, fontSize: 24, lineHeight: '30px', color: c.text },
  h2: { fontFamily: font.jakarta, fontWeight: 600, fontSize: 18, lineHeight: '24px', color: c.text },
  price: { fontFamily: font.jakarta, fontWeight: 700, fontSize: 17, lineHeight: '22px', color: c.limeInk },
  body: { fontFamily: font.dm, fontWeight: 400, fontSize: 15, lineHeight: '22px', color: c.text },
  medium: { fontFamily: font.dm, fontWeight: 500, fontSize: 15, lineHeight: '22px', color: c.text },
  button: { fontFamily: font.dm, fontWeight: 600, fontSize: 14, lineHeight: '20px', color: c.text },
  small: { fontFamily: font.dm, fontWeight: 400, fontSize: 13, lineHeight: '18px', color: c.muted },
  caption: { fontFamily: font.dm, fontWeight: 400, fontSize: 12, lineHeight: '16px', color: c.muted },
} satisfies Record<string, CSSProperties>;

const row: CSSProperties = { display: 'flex', alignItems: 'center' };
const center: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'center' };
const card: CSSProperties = { background: c.white, border: `1px solid ${c.border}`, borderRadius: 20 };
const photo = (name: string) => staticFile(`photos/${name}.jpg`);
const cedis = (n: number) => `GH₵${n.toFixed(2)}`;

function Glyph({ icon: Icon, size = 24, color = c.text }: { icon: LucideIcon; size?: number; color?: string }) {
  return <Icon color={color} size={size} strokeWidth={1.75} />;
}

function StatusBar() {
  return (
    <div style={{ ...row, position: 'absolute', zIndex: 5, top: 0, left: 0, right: 0, height: 54, padding: '6px 30px 0 44px', justifyContent: 'space-between' }}>
      <span style={{ ...type.button, fontSize: 16 }}>9:41</span>
      <span style={{ ...row, gap: 6 }}>
        <svg width="18" height="12" fill={c.text}>
          <rect x="0" y="8" width="3" height="4" rx="1" />
          <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
          <rect x="10" y="3" width="3" height="9" rx="1" />
          <rect x="15" y="0" width="3" height="12" rx="1" />
        </svg>
        <svg width="27" height="13" fill="none">
          <rect x="0.5" y="0.5" width="23" height="12" rx="3.8" stroke={c.text} strokeOpacity={0.4} />
          <rect x="2" y="2" width="20" height="9" rx="2.4" fill={c.text} />
          <rect x="25" y="4.5" width="1.6" height="4" rx="0.8" fill={c.text} fillOpacity={0.5} />
        </svg>
      </span>
    </div>
  );
}

function Page({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <div style={{ position: 'absolute', inset: 0, background: c.white, ...style }}>{children}</div>;
}

const categories = [
  { label: 'Food & Drinks', icon: Utensils },
  { label: 'Fashion & Style', icon: Shirt },
  { label: 'Services', icon: Sparkles },
] as const;

const tabs = [
  ['Home', House],
  ['Explore', Search],
  ['Chats', MessageCircle],
  ['Orders', ClipboardCheck],
  ['Profile', User],
] as const;

function TabBar({ active }: { active: string }) {
  return (
    <div
      style={{
        ...row,
        position: 'absolute',
        left: PAD,
        right: PAD,
        bottom: 22,
        height: 62,
        padding: 4,
        borderRadius: 999,
        background: 'rgba(255,255,255,.92)',
        border: `1px solid ${c.border}`,
        boxShadow: '0 10px 30px rgba(40,16,110,.14)',
      }}
    >
      {tabs.map(([label, icon]) => {
        const on = label === active;
        return (
          <div key={label} style={{ ...center, flex: 1, height: '100%', flexDirection: 'column', gap: 2, borderRadius: 999, background: on ? c.mist : 'transparent' }}>
            <Glyph color={on ? c.limeInk : c.muted} icon={icon} size={22} />
            <span style={{ ...type.caption, fontSize: 10, lineHeight: '12px', fontWeight: on ? 600 : 500, color: on ? c.limeInk : c.muted }}>{label}</span>
          </div>
        );
      })}
    </div>
  );
}

function SearchField({ children, submit = false, scale = 1 }: { children: ReactNode; submit?: boolean; scale?: number }) {
  return (
    <div style={{ ...row, gap: 8, height: 52, padding: submit ? '0 2px 0 16px' : '0 16px', borderRadius: 999, background: c.mist, border: `1px solid ${c.border}`, transform: `scale(${scale})` }}>
      <Glyph color={c.lilacInk} icon={Search} />
      <span style={{ flex: 1 }}>{children}</span>
      {submit ? (
        <span style={{ ...center, width: 48, height: 48, borderRadius: 999, background: c.lime }}>
          <Glyph icon={ArrowRight} size={16} />
        </span>
      ) : null}
    </div>
  );
}

/** Home: PageHero, SearchBar, CategoryTile, PromoCard, VendorCard. */
function Home({ t }: { t: number }) {
  const scroll = 46 * easeInOut(seg(t, cue.find + 0.75, cue.find + 1.2)) * (1 - easeInOut(seg(t, cue.tapSearch - 0.22, cue.tapSearch - 0.02)));
  return (
    <Page>
      <div style={{ position: 'absolute', left: PAD, right: 0, top: 66, transform: `translateY(${-scroll}px)` }}>
        <div style={{ ...row, justifyContent: 'space-between', paddingRight: PAD }}>
          <span style={type.hero}>
            Hey, <span style={{ color: c.limeInk }}>Ama</span>
          </span>
          <span style={{ ...center, position: 'relative', width: 48, height: 48, borderRadius: 999, background: c.mist, border: `1px solid ${c.border}` }}>
            <Glyph icon={Bell} />
            <i style={{ position: 'absolute', top: 10, right: 11, width: 9, height: 9, borderRadius: 9, background: c.limeDeep }} />
          </span>
        </div>
        <div style={{ margin: `12px ${PAD}px 20px 0` }}>
          <SearchField scale={1 - 0.035 * press(t, cue.tapSearch)}>
            <span style={{ ...type.body, color: c.muted }}>Search campus</span>
          </SearchField>
        </div>
        <div style={{ ...row, gap: 12 }}>
          {categories.map((item) => (
            <span key={item.label} style={{ ...row, flex: 'none', gap: 8, height: 48, padding: '0 16px 0 4px', borderRadius: 999, border: `1px solid ${c.border}` }}>
              <span style={{ ...center, width: 36, height: 36, borderRadius: 999, background: c.limeSoft }}>
                <Glyph color={c.limeInk} icon={item.icon} />
              </span>
              <span style={{ ...type.medium, whiteSpace: 'nowrap' }}>{item.label}</span>
            </span>
          ))}
        </div>
        <div style={{ position: 'relative', height: 196, margin: `20px ${PAD}px 0 0`, borderRadius: 28, overflow: 'hidden', background: c.navy }}>
          <Img src={photo('promo-food')} style={{ position: 'absolute', right: 0, top: 0, width: '74%', height: '100%', objectFit: 'cover' }} />
          <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(90deg, ${c.navy} 34%, rgba(7,27,54,0))` }} />
          <div style={{ position: 'absolute', left: 20, top: 22, fontFamily: font.jakarta }}>
            <div style={{ color: '#B7FF32', fontWeight: 600, fontSize: 11, letterSpacing: 1.1 }}>CAMPUS SPECIAL</div>
            <div style={{ marginTop: 8, color: '#fff', fontWeight: 800, fontSize: 24, lineHeight: '28px' }}>
              Good food,
              <br />
              <span style={{ color: '#B7FF32' }}>great vibes!</span>
            </div>
            <div style={{ margin: '8px 0 12px', color: '#E9DCFF', fontWeight: 600, fontSize: 13, lineHeight: '18px' }}>
              Meals and snacks from
              <br />
              people on campus.
            </div>
            <span style={{ ...row, display: 'inline-flex', gap: 4, height: 34, padding: '0 16px', borderRadius: 999, background: '#B7FF32', color: c.navy, fontWeight: 600, fontSize: 13 }}>
              Explore Food <Glyph icon={ArrowRight} size={16} />
            </span>
          </div>
        </div>
        <div style={{ ...row, justifyContent: 'space-between', margin: `24px ${PAD}px 12px 0` }}>
          <span style={type.h2}>Popular Vendors</span>
          <span style={{ ...row, gap: 4, ...type.button, color: c.lilacInk }}>
            See all <Glyph color={c.lilacInk} icon={ArrowRight} size={16} />
          </span>
        </div>
        <div style={{ ...row, gap: 12 }}>
          {[
            ['Campus Kitchen', 'Food & Drinks', 'cat-food'],
            ['Style Corner', 'Fashion & Style', 'cat-fashion'],
          ].map(([name, kind, image]) => (
            <div key={name} style={{ ...card, position: 'relative', flex: 'none', width: 220, overflow: 'hidden' }}>
              <Img src={photo(image!)} style={{ display: 'block', width: '100%', height: 128, objectFit: 'cover' }} />
              <div style={{ padding: 16 }}>
                <div style={type.h2}>{name}</div>
                <div style={{ ...type.caption, margin: '4px 0', color: c.lilacInk }}>{kind}</div>
              </div>
              <span style={{ ...center, position: 'absolute', right: 12, bottom: 12, width: 48, height: 48, borderRadius: 999, background: c.indigo }}>
                <Glyph color={c.white} icon={ChevronRight} size={16} />
              </span>
            </div>
          ))}
        </div>
      </div>
      <div style={{ position: 'absolute', inset: '0 0 auto', height: 56, background: 'linear-gradient(#fff 70%, rgba(255,255,255,0))' }} />
      <TabBar active="Home" />
    </Page>
  );
}

const products = [
  { title: 'Jollof bowl', price: 40, shop: 'Campus Kitchen', image: 'promo-food', position: '70% 50%' },
  { title: 'Pinafore dress', price: 120, shop: 'Style Corner', image: 'cat-fashion', position: '24% 50%' },
  { title: 'Knotless braids', price: 150, shop: 'Braids by Efua', image: 'cat-services', position: '50% 50%' },
  { title: 'Headphones', price: 180, shop: 'Gadget Hub', image: 'cat-electronics', position: '85% 50%' },
] as const;

/** Search results: SearchBar and ProductCard. */
function Results({ t }: { t: number }) {
  return (
    <Page>
      <div style={{ position: 'absolute', left: PAD, right: PAD, top: 66 }}>
        <SearchField submit>
          <span style={{ ...type.body, color: c.muted }}>Search campus</span>
        </SearchField>
        <div style={{ ...row, gap: 8, marginTop: 16, overflow: 'hidden' }}>
          {['All', 'Food & Drinks', 'Fashion & Style', 'Services'].map((label, i) => (
            <span key={label} style={{ ...type.button, flex: 'none', padding: '8px 16px', borderRadius: 999, border: `1px solid ${i ? c.border : c.lime}`, background: i ? c.white : c.lime }}>
              {label}
            </span>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 20 }}>
          {products.map((item, i) => {
            const u = seg(t, cue.results + 0.08 + i * 0.09, cue.results + 0.55 + i * 0.09);
            const tap = i === 0 ? press(t, cue.tapProduct) : 0;
            return (
              <div
                key={item.title}
                style={{
                  ...card,
                  overflow: 'hidden',
                  opacity: seg(u, 0, 0.3),
                  transform: `translateY(${(1 - overshoot(u, 1.3)) * 120}px) scale(${1 - 0.05 * tap})`,
                  borderColor: tap > 0.2 ? c.limeInk : c.border,
                }}
              >
                <Img src={photo(item.image)} style={{ display: 'block', width: '100%', height: 148, objectFit: 'cover', objectPosition: item.position }} />
                <div style={{ display: 'grid', gap: 4, padding: 12 }}>
                  <span style={type.medium}>{item.title}</span>
                  <span style={type.price}>{cedis(item.price)}</span>
                  <span style={type.caption}>{item.shop}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <TabBar active="Explore" />
    </Page>
  );
}

const thread = [
  { mine: true, body: 'Hi, is this still available?', time: '9:41 AM' },
  { mine: false, body: 'Yes it is. Where should we meet?', time: '9:41 AM' },
  { mine: true, body: 'Main gate, after my 2pm class', time: '9:42 AM' },
  { mine: false, body: 'See you there', time: '9:42 AM' },
] as const;

/** Chat: ChatBubble, ReceiptMarks, MessageComposer. */
function Chat({ t }: { t: number }) {
  return (
    <Page>
      <div style={{ ...row, position: 'absolute', left: PAD, right: PAD, top: 62, gap: 12 }}>
        <span style={{ ...center, width: 48, height: 48, borderRadius: 999, background: c.mist, border: `1px solid ${c.border}` }}>
          <Glyph icon={ChevronLeft} />
        </span>
        <span style={{ ...center, position: 'relative', width: 48, height: 48, borderRadius: 999, background: c.indigo, border: `2px solid ${c.lilac}`, ...type.button, color: c.white }}>
          CK
          <i style={{ position: 'absolute', right: -2, bottom: -2, width: 12, height: 12, borderRadius: 12, background: c.lime, border: `1px solid ${c.white}` }} />
        </span>
        <span>
          <div style={type.medium}>Campus Kitchen</div>
          <div style={{ ...row, gap: 12, marginTop: 4 }}>
            <span style={{ ...type.caption, color: c.limeInk }}>Online</span>
            <span style={{ ...type.caption, color: c.lilacInk }}>View shop</span>
          </div>
        </span>
      </div>
      <div style={{ position: 'absolute', left: PAD, right: PAD, top: 136, display: 'grid', gap: 14 }}>
        <div style={{ ...type.caption, justifySelf: 'center' }}>Today</div>
        {thread.map((message, i) => {
          const at = cue.bubbles[i]!;
          const u = seg(t, at, at + 0.36);
          const read = t > (cue.bubbles[i + 1] ?? Infinity) - 0.25;
          return (
            <div
              key={message.body}
              style={{
                justifySelf: message.mine ? 'end' : 'start',
                maxWidth: '82%',
                padding: '12px 16px 8px',
                borderRadius: message.mine ? '16px 16px 8px 16px' : '16px 16px 16px 8px',
                background: message.mine ? c.violet : c.mist,
                opacity: seg(u, 0, 0.2),
                transformOrigin: message.mine ? '100% 100%' : '0% 100%',
                transform: `scale(${mix(0.3, 1, overshoot(u, 2.4))})`,
              }}
            >
              <div style={{ ...type.body, color: message.mine ? c.white : c.text }}>{message.body}</div>
              <div style={{ ...row, justifyContent: 'flex-end', gap: 4, marginTop: 4 }}>
                <span style={{ ...type.caption, color: message.mine ? c.onVioletMuted : c.muted }}>{message.time}</span>
                {message.mine ? <CheckCheck color={read ? c.lime : c.onVioletMuted} size={16} strokeWidth={2.6} /> : null}
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ ...row, position: 'absolute', left: PAD, right: PAD, bottom: 34, gap: 8 }}>
        <span style={{ ...center, width: 48, height: 48, borderRadius: 999, background: c.mist, border: `1px solid ${c.border}` }}>
          <Glyph icon={Plus} />
        </span>
        <span style={{ ...row, ...type.body, flex: 1, height: 48, padding: '0 16px', borderRadius: 999, background: c.mist, border: `1px solid ${c.border}`, color: c.muted }}>Write a message</span>
        <span style={{ ...center, width: 48, height: 48, borderRadius: 999, background: c.lime }}>
          <Glyph icon={ArrowRight} size={16} />
        </span>
      </div>
    </Page>
  );
}

function Choice({ label, detail, on }: { label: string; detail: string; on: boolean }) {
  return (
    <div style={{ display: 'grid', gap: 4, padding: 12, borderRadius: 16, border: `1px solid ${on ? c.limeInk : c.border}`, boxShadow: on ? `inset 0 0 0 1px ${c.limeInk}` : 'none' }}>
      <span style={type.medium}>{label}</span>
      <span style={type.small}>{detail}</span>
    </div>
  );
}

const place = 'Main gate';

/** OrderSheet: QuantityStepper, TextField, PayChoice, Button. */
function Sheet({ t }: { t: number }) {
  const up = expoOut(seg(t, cue.order + 0.1, cue.order + 0.7));
  const down = easeInOut(seg(t, cue.tapPlace + 0.3, cue.tapPlace + 0.65));
  const quantity = t < cue.tapPlus ? 1 : 2;
  const typed = place.slice(0, Math.round(place.length * seg(t, cue.typeFrom, cue.typeTo)));
  const typing = t > cue.typeFrom - 0.2 && t < cue.typeTo + 0.3;
  const tap = press(t, cue.tapPlace);
  const step: CSSProperties = { ...center, width: 48, height: 48, borderRadius: 999 };
  return (
    <>
      <div style={{ position: 'absolute', inset: 0, background: `rgba(0,0,0,${0.55 * up * (1 - down)})` }} />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          display: 'grid',
          gap: 16,
          padding: '20px 20px 40px',
          borderRadius: '20px 20px 0 0',
          background: c.white,
          transform: `translateY(${(1 - up + down) * 104}%)`,
        }}
      >
        <span style={type.h2}>Place order</span>
        <div style={{ ...row, gap: 12 }}>
          <span style={{ flex: 1 }}>
            <div style={type.medium}>Jollof bowl</div>
            <div style={{ ...type.price, marginTop: 4 }}>{cedis(40)}</div>
          </span>
          <span style={{ ...step, background: c.mist, border: `1px solid ${c.border}` }}>
            <Glyph icon={Minus} size={16} />
          </span>
          <span style={{ ...type.medium, width: 20, textAlign: 'center', transform: `scale(${1 + 0.5 * Math.abs(ring(t, cue.tapPlus, 14, 8))})` }}>{quantity}</span>
          <span style={{ ...step, background: c.lime, transform: `scale(${1 - 0.14 * press(t, cue.tapPlus)})` }}>
            <Glyph icon={Plus} size={16} />
          </span>
        </div>
        <div>
          <div style={type.medium}>Where should the vendor meet you?</div>
          <div style={{ ...row, height: 52, marginTop: 8, padding: '0 16px', borderRadius: 999, background: c.mist, border: `1px solid ${typing ? c.violet : c.border}` }}>
            <span style={{ ...type.body, color: typed ? c.text : c.muted }}>{typed || 'Hall, hostel, or gate'}</span>
            {typing && typed ? <i style={{ width: 2, height: 20, marginLeft: 1, background: c.violet }} /> : null}
          </div>
        </div>
        <div style={{ ...row, justifyContent: 'space-between' }}>
          <span style={type.medium}>Total</span>
          <span style={type.price}>{cedis(40 * quantity)}</span>
        </div>
        <div style={{ display: 'grid', gap: 12 }}>
          <Choice detail="Pay when you meet" label="Cash on delivery" on />
          <Choice detail="You pay after the vendor accepts your order." label="Pay online (mobile money or card)" on={false} />
        </div>
        <div style={{ ...center, ...type.button, height: 52, borderRadius: 999, background: tap > 0.3 ? '#9BDD34' : c.lime, transform: `scale(${1 - 0.05 * tap})` }}>Place order</div>
      </div>
    </>
  );
}

const steps = ['Preparing', 'Ready', 'Completed'] as const;
const pills = {
  pending: { label: 'Pending', fill: c.warning, text: '#101018', border: c.warning, note: 'Waiting for the shop to accept.' },
  preparing: { label: 'Preparing', fill: c.violet, text: c.white, border: c.violet, note: 'The shop is preparing your order.' },
  ready: { label: 'Ready', fill: c.violet, text: c.white, border: c.violet, note: 'Ready for you at the meeting point.' },
  completed: { label: 'Completed', fill: c.white, text: c.limeInk, border: c.limeInk, note: 'This order is complete.' },
} as const;

/** Order: StatusPill, OrderTimeline, item card, DetailRow. */
function Order({ t }: { t: number }) {
  const times = [cue.preparing, cue.ready, cue.completed] as const;
  const status = t < cue.preparing ? 'pending' : t < cue.ready ? 'preparing' : t < cue.completed ? 'ready' : 'completed';
  const pill = pills[status];
  const last = times.filter((at) => t >= at).at(-1) ?? 0;
  const bump = 1 + 0.16 * ring(t, last, 24, 9);
  return (
    <Page>
      <div style={{ ...row, position: 'absolute', left: PAD, top: 62, gap: 8 }}>
        <span style={{ ...center, width: 48, height: 48, borderRadius: 999, background: c.mist, border: `1px solid ${c.border}` }}>
          <Glyph icon={ChevronLeft} />
        </span>
        <span style={type.h1}>Order</span>
      </div>
      <div style={{ position: 'absolute', left: PAD, right: PAD, top: 130, display: 'grid', gap: 20 }}>
        <div>
          <div style={{ ...row, justifyContent: 'space-between' }}>
            <span style={type.h2}>Campus Kitchen</span>
            <span style={{ ...row, ...type.button, gap: 4, height: 32, padding: '0 12px', borderRadius: 999, background: pill.fill, color: pill.text, border: `1px solid ${pill.border}`, transform: `scale(${bump})` }}>
              {status === 'completed' ? <Check color={c.limeInk} size={16} strokeWidth={2} /> : null}
              {pill.label}
            </span>
          </div>
          <div style={{ ...type.small, marginTop: 8 }}>{pill.note}</div>
        </div>
        <div style={{ ...card, display: 'flex', padding: '20px 12px' }}>
          {steps.map((label, i) => {
            const reached = seg(t, times[i]!, times[i]! + 0.3);
            const done = i < 2 ? t >= times[i + 1]! : t >= times[2];
            const current = !done && reached > 0;
            const wire = seg(t, times[i]! - 0.22, times[i]!);
            return (
              <div key={label} style={{ position: 'relative', flex: 1, display: 'grid', justifyItems: 'center', gap: 8 }}>
                {i > 0 ? (
                  <div style={{ position: 'absolute', top: 14.5, right: '50%', width: '100%', height: 3, background: c.border }}>
                    <div style={{ width: `${wire * 100}%`, height: 3, background: c.limeDeep }} />
                  </div>
                ) : null}
                <div
                  style={{
                    ...center,
                    position: 'relative',
                    zIndex: 1,
                    width: 32,
                    height: 32,
                    borderRadius: 999,
                    border: reached > 0 ? 'none' : `1px solid ${c.border}`,
                    background: done ? c.lime : current ? c.violet : c.white,
                    transform: `scale(${reached > 0 ? 1 + 0.5 * ring(t, times[i]!, 20, 8) : 1})`,
                  }}
                >
                  {done ? <Check color="#101018" size={16} strokeWidth={2.4} /> : null}
                  {current ? <i style={{ width: 12, height: 12, borderRadius: 12, background: c.white }} /> : null}
                </div>
                <span style={{ ...type.caption, color: current ? c.violet : done ? c.text : c.muted }}>{label}</span>
              </div>
            );
          })}
        </div>
        <div style={{ ...card, display: 'grid', gap: 16, padding: 20 }}>
          <div style={{ ...row, gap: 12 }}>
            <span style={{ ...type.medium, flex: 1 }}>Jollof bowl</span>
            <span style={type.caption}>× 2</span>
            <span style={type.price}>{cedis(40)}</span>
          </div>
          <div style={{ height: 1, background: c.border }} />
          <div style={{ ...row, justifyContent: 'space-between' }}>
            <span style={type.medium}>Total</span>
            <span style={type.price}>{cedis(80)}</span>
          </div>
        </div>
        <div style={{ ...card, display: 'grid', gap: 16, padding: 20 }}>
          {[
            ['Payment', 'Cash on delivery'],
            ['Meeting point', 'Main gate'],
          ].map(([label, value]) => (
            <div key={label}>
              <div style={type.caption}>{label}</div>
              <div style={{ ...type.body, marginTop: 4 }}>{value}</div>
            </div>
          ))}
        </div>
      </div>
    </Page>
  );
}

/** A page pushed in from the right, the way the app's stack does it. */
function Push({ t, at, children }: { t: number; at: number; children: ReactNode }) {
  if (t < at) return null;
  const u = expoOut(seg(t, at, at + 0.5));
  return (
    <div style={{ position: 'absolute', inset: 0, transform: `translateX(${(1 - u) * 100}%)`, boxShadow: u < 1 ? '-20px 0 40px rgba(30,10,80,.18)' : 'none' }}>{children}</div>
  );
}

const taps = [
  { at: cue.tapSearch, x: 196, y: 144 },
  { at: cue.tapProduct, x: 104, y: 300 },
  { at: cue.tapPlus, x: 349, y: 411 },
  { at: cue.tapPlace, x: 196, y: 791 },
] as const;

export function Screen({ t }: { t: number }) {
  // The display wakes when the phone is plugged in.
  const asleep = 1 - easeOut(seg(t, cue.find + 0.42, cue.find + 0.6));
  return (
    <div style={{ position: 'absolute', width: SCREEN.width, height: SCREEN.height, overflow: 'hidden', background: c.white, WebkitFontSmoothing: 'antialiased' }}>
      {t < cue.results + 0.5 ? <Home t={t} /> : null}
      {t < cue.chat + 0.5 ? (
        <Push at={cue.results} t={t}>
          <Results t={t} />
        </Push>
      ) : null}
      {t < cue.tapPlace + 0.8 ? (
        <Push at={cue.chat - 0.12} t={t}>
          <Chat t={t} />
        </Push>
      ) : null}
      {t > cue.tapPlace + 0.25 ? <Push at={cue.tapPlace + 0.25} t={t}><Order t={t} /></Push> : null}
      {t > cue.order && t < cue.tapPlace + 0.7 ? <Sheet t={t} /> : null}
      <StatusBar />
      {taps.map((tap) => {
        const u = seg(t, tap.at - 0.16, tap.at + 0.34);
        if (u === 0 || u === 1) return null;
        return (
          <div
            key={tap.at}
            style={{
              position: 'absolute',
              zIndex: 6,
              left: tap.x - 32,
              top: tap.y - 32,
              width: 64,
              height: 64,
              borderRadius: 64,
              background: 'rgba(91,51,238,.32)',
              border: `2px solid ${c.violet}`,
              opacity: u < 0.35 ? u / 0.35 : 1 - (u - 0.35) / 0.65,
              transform: `scale(${u < 0.35 ? mix(1.3, 0.7, u / 0.35) : mix(0.7, 1.5, (u - 0.35) / 0.65)})`,
            }}
          />
        );
      })}
      <div style={{ position: 'absolute', inset: 0, zIndex: 7, background: '#07040F', opacity: asleep }} />
    </div>
  );
}
