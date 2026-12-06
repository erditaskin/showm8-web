import { z } from "zod";

export const people = [
  {
    id: "ece",
    name: "eceizliyor",
    fullName: "Ece Yılmaz",
    shareName: true,
    handle: "@eceizliyor",
    initials: "EY",
    tone: "lavender",
    bio: "Bilim kurgu ve mini dizilere zaafım var.",
  },
  {
    id: "mert",
    name: "mertk",
    fullName: "Mert Kaya",
    shareName: false,
    handle: "@mertk",
    initials: "MK",
    tone: "mint",
    bio: "Dizi finalinden sonra jeneriği sonuna kadar izlerim.",
  },
  {
    id: "deniz",
    name: "denizar",
    fullName: "Deniz Arslan",
    shareName: false,
    handle: "@denizar",
    initials: "DA",
    tone: "peach",
    bio: "İyi bir polisiye her zaman listemde.",
  },
  {
    id: "selin",
    name: "selind",
    fullName: "Selin Demir",
    shareName: true,
    handle: "@selind",
    initials: "SD",
    tone: "lavender",
    bio: "Bir bölüm daha.",
  },
  {
    id: "irem",
    name: "iremizliyor",
    fullName: "İrem Aydın",
    shareName: false,
    handle: "@iremizliyor",
    initials: "İA",
    tone: "mint",
    bio: "Kısa diziler ve iyi soundtrack’ler.",
  },
  {
    id: "can",
    name: "candas",
    fullName: "Can Daş",
    shareName: false,
    handle: "@candas",
    initials: "CD",
    tone: "peach",
    bio: "Her hafta bir bölüm.",
  },
] as const;
export type Person = {
  id: string; alias?: string; name: string; fullName: string; shareName: boolean; handle: string;
  initials: string; tone: "lavender" | "mint" | "peach"; bio: string; photo?: string;
};
export const personById = (id: string | null) =>
  people.find((person) => person.id === id);

const memberIdSchema = z.string();
const relationship = z.enum(["friend", "incoming", "outgoing", "blocked"]);
export const relationshipsSchema = z.record(memberIdSchema, relationship.optional());
export const relationshipsPreview: z.infer<typeof relationshipsSchema> = {
  ece: "friend",
  mert: "friend",
  deniz: "incoming",
  selin: "outgoing",
};

const chat = z.object({
  id: z.string(),
  from: z.enum(["me", "member"]),
  body: z.string(),
  at: z.iso.datetime().optional(),
});
export const chatsSchema = z.record(memberIdSchema, z.array(chat).optional());
export const chatsPreview: z.infer<typeof chatsSchema> = {
  ece: [
    {
      id: "first",
      at: "2026-12-01T16:15:00Z",
      from: "member",
      body: "Severance’a başlayabildin mi? İlk bölümden sonra konuşalım.",
    },
    {
      id: "second",
      at: "2026-12-01T16:19:00Z",
      from: "me",
      body: "Bu akşam izleme listemde!",
    },
    {
      id: "ece-3",
      at: "2026-12-03T17:10:00Z",
      from: "member",
      body: "Bence en güzeli hiçbir şey okumadan başlamak. Ben de ikinci sezona geçtim.",
    },
    {
      id: "ece-4",
      at: "2026-12-03T17:24:00Z",
      from: "me",
      body: "O zaman izleyince bölüm sayfasında konuşuruz.",
    },
    {
      id: "ece-5",
      at: "2026-12-05T18:23:00Z",
      from: "member",
      body: "Bu arada listeme Dark ve Fallout’u da ekledim.",
    },
  ],
  mert: [
    {
      id: "third",
      at: "2026-11-29T12:42:00Z",
      from: "member",
      body: "The Bear’ı listeme ekledim. Öneri için teşekkürler.",
    },
    {
      id: "mert-2",
      at: "2026-11-29T12:47:00Z",
      from: "me",
      body: "İlk bölüm yarım saat, denemek için iyi bir seçim.",
    },
    {
      id: "mert-3",
      at: "2026-12-02T19:08:00Z",
      from: "member",
      body: "Bitirdim bile. O mutfak sahnelerinden sonra hâlâ acele ediyormuşum gibi hissediyorum.",
    },
    {
      id: "mert-4",
      at: "2026-12-03T16:19:00Z",
      from: "me",
      body: "İkinci bölüm daha da iyi. Sonra Shōgun’a da bir bak.",
    },
  ],
};

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_.]{3,32}$/u);
const profilePhoto = z
  .string()
  .max(1_400_000)
  .regex(/^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/iu);
export const profileSchema = z.object({
  username: usernameSchema.default("adadizi"),
  shareName: z.boolean().default(false),
  photo: profilePhoto.optional(),
  name: z.string().min(1).max(60),
  bio: z.string().max(240),
  profile: z.enum(["public", "private"]),
  activity: z.enum(["public", "friendsVisibility", "private"]),
  lists: z.enum(["public", "private"]),
});
export const profilePreview: z.infer<typeof profileSchema> = {
  username: "adadizi",
  shareName: false,
  name: "Ada Yıldız",
  bio: "Dizi günlüklerim, yarım bıraktıklarım ve bir bölüm daha dediklerim.",
  profile: "public",
  activity: "friendsVisibility",
  lists: "private",
};

export const listsSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string().min(1).max(80),
    description: z.string().max(300),
    visibility: z.enum(["public", "private"]),
    shows: z.array(z.string()),
  }),
);
export const listsPreview: z.infer<typeof listsSchema> = [
  {
    id: "bir-bolum-daha",
    name: "Bir bölüm daha",
    description: "Bölüm bitince durmanın zor olduğu diziler.",
    visibility: "public",
    shows: ["severance", "dark", "the-bear"],
  },
  {
    id: "hafta-sonu",
    name: "Hafta sonu listesi",
    description: "Sıradaki hafta sonuna sakladıklarım.",
    visibility: "private",
    shows: ["fallout", "adolescence"],
  },
  {
    id: "yerli-ve-yabanci",
    name: "Farklı dünyalar",
    description: "Farklı şehirler, dönemler ve atmosferler.",
    visibility: "public",
    shows: ["bir-baskadir", "shogun", "dark"],
  },
  {
    id: "bitirdiklerim",
    name: "Bitirdiklerim",
    description: "Son bölümden sonra dönüp tekrar düşündüklerim.",
    visibility: "private",
    shows: ["better-call-saul", "bir-baskadir", "adolescence"],
  },
];

export const notifications = [
  {
    id: "mention",
    title: "@mertk bir bölüm yorumunda senden bahsetti.",
    titleEn: "@mertk mentioned you in an episode comment.",
    time: "15 dk önce",
    href: "/shows/the-bear/seasons/1/episodes/2#discussion-title",
  },
  {
    id: "friend",
    titleEn: "@denizar sent you a friend request.",
    title: "@denizar arkadaşlık isteği gönderdi.",
    time: "25 dk önce",
    href: "/friends",
  },
  {
    id: "episode",
    titleEn: "A Severance episode was added to the sample schedule.",
    title: "Severance için örnek yayın takvimine yeni bölüm eklendi.",
    time: "1 sa önce",
    href: "/calendar",
  },
  {
    id: "comment",
    titleEn: "@eceizliyor replied to your episode comment.",
    title: "@eceizliyor bölüm yorumuna yanıt verdi.",
    time: "2 sa önce",
    href: "/shows/severance/seasons/2/episodes/1",
  },
  {
    id: "correction",
    titleEn: "Your catalog correction request was updated.",
    title: "Katalog düzeltme talebinin durumu güncellendi.",
    time: "Dün",
    href: "/catalog-corrections",
  },
  {
    id: "rating",
    title: "@mertk The Bear bölümüne puan verdi.",
    titleEn: "@mertk rated an episode of The Bear.",
    time: "Dün",
    href: "/shows/the-bear/seasons/1/episodes/2",
  },
  {
    id: "message",
    title: "@eceizliyor yeni bir mesaj gönderdi.",
    titleEn: "@eceizliyor sent you a message.",
    time: "Dün",
    href: "/messages?member=ece",
  },
  {
    id: "list",
    title: "@mertk yeni bir dizi listesi oluşturdu.",
    titleEn: "@mertk created a show list.",
    time: "Dün",
    href: "/members/mert",
  },
];
export const readSchema = z.array(z.string());
export const notificationPrefsSchema = z.object({
  notifyActivity: z.boolean(),
  notifyAiring: z.boolean(),
  notifyMessages: z.boolean(),
});
export const notificationPrefs = {
  notifyActivity: true,
  notifyAiring: true,
  notifyMessages: true,
};

export const correctionKinds = [
  "show",
  "season",
  "episode",
  "artwork",
  "other",
] as const;
export const correctionStates = [
  "pending",
  "reviewing",
  "approved",
  "rejected",
  "info",
] as const;
export const correctionsSchema = z.array(
  z.object({
    id: z.string(),
    show: z.string(),
    kind: z.enum(correctionKinds),
    current: z.string(),
    proposed: z.string(),
    description: z.string(),
    evidence: z.string(),
    status: z.enum(correctionStates),
  }),
);
export const correctionsPreview: z.infer<typeof correctionsSchema> = [
  {
    id: "sample-1",
    show: "dark",
    kind: "episode",
    current: "Episode 1",
    proposed: "Secrets",
    description: "Bölüm adı önerisi.",
    evidence: "",
    status: "reviewing",
  },
];
export const reportsSchema = z.array(
  z.object({
    id: z.string(),
    subject: z.string(),
    reason: z.string(),
    resolved: z.boolean(),
  }),
);
export const reportsPreview: z.infer<typeof reportsSchema> = [
  {
    id: "report-1",
    subject: "Severance · Bölüm yorumu",
    reason: "Yorum spoiler olarak işaretlenmemiş.",
    resolved: false,
  },
];

export const moderationMemberStates = [
  "active",
  "limited",
  "blocked",
  "closed",
] as const;
export const moderatedMembersSchema = z.partialRecord(
  memberIdSchema,
  z.enum(moderationMemberStates),
);
