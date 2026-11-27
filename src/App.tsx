import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Heart,
  Utensils,
  Compass,
  Award,
  Send,
  Gift,
  BookOpen,
  RefreshCw,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';
import {
  CategoryKey,
  ContentItem,
  ExchangeRecord,
  PostItem,
  RankInfo,
  RePositivePrompt
} from './types';
import { FALLBACK_ITEMS, FALLBACK_POSTS, FALLBACK_PROMPTS } from './data/fallbackData';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

const CATEGORY_META: Record<
  CategoryKey,
  {
    label: string;
    emoji: string;
    english: string;
    desc: string;
    color: string;
    softBg: string;
  }
> = {
  food: {
    label: '食べるもの',
    emoji: '💚',
    english: 'Recovery / 食活',
    desc: '脳活・美活・健活レシピ＆おすすめカフェ・クーポン情報',
    color: '#2E9E6B',
    softBg: 'rgba(46, 158, 107, 0.12)'
  },
  spark: {
    label: 'ときめくもの',
    emoji: '🩷',
    english: 'Reboot / 快活',
    desc: 'ファッション・美容・香り・ピラティス・美術館・トレンド',
    color: '#E85D9E',
    softBg: 'rgba(232, 93, 158, 0.12)'
  },
  goal: {
    label: '目指すもの',
    emoji: '💜',
    english: 'Relief / 脳活・極み',
    desc: '資産形成・理想の住まいやアイテム・朝活・読書・自己啓発',
    color: '#7C5CE6',
    softBg: 'rgba(124, 92, 230, 0.12)'
  }
};

const POINT_PARTNERS = [
  { name: '楽天ポイント', cost: 100, tag: '本・コスメ・日用品に' },
  { name: 'Vポイント', cost: 100, tag: 'カフェ・コンビニで使える' },
  { name: 'AEONポイント', cost: 100, tag: '毎日のヘルシー食材に' },
  { name: 'Amazonポイント', cost: 100, tag: '読書・ライフスタイル雑貨に' }
];

function calcLocalRank(points: number, postCount: number): RankInfo {
  const score = points + postCount * 40;
  if (score >= 600) return { name: 'Happiness Designer', level: 4, next: null };
  if (score >= 350) return { name: 'Radiance Creator', level: 3, next: 600 - score };
  if (score >= 180) return { name: 'Lovely Explorer', level: 2, next: 350 - score };
  return { name: 'Prism Starter', level: 1, next: 180 - score };
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<'home' | 'column' | 'output' | 'points'>('home');
  const [selectedCategory, setSelectedCategory] = useState<CategoryKey>('food');

  const [points, setPoints] = useState<number>(120);
  const [items, setItems] = useState<ContentItem[]>(FALLBACK_ITEMS);
  const [posts, setPosts] = useState<PostItem[]>(FALLBACK_POSTS);
  const [exchanges, setExchanges] = useState<ExchangeRecord[]>([]);
  const [rank, setRank] = useState<RankInfo>(calcLocalRank(120, 2));

  // Re_Positive interactive state
  const [worryInput, setWorryInput] = useState('');
  const [activePrompt, setActivePrompt] = useState<RePositivePrompt>(FALLBACK_PROMPTS[0]);
  const [rePositiveLoading, setRePositiveLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Output post state
  const [postUser, setPostUser] = useState('Tomo.H');
  const [postCategory, setPostCategory] = useState<CategoryKey>('food');
  const [postTitle, setPostTitle] = useState('');
  const [postComment, setPostComment] = useState('');
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  useEffect(() => {
    const fetchInitial = async () => {
      if (!API_BASE) {
        const saved = localStorage.getItem('design_happiness_local');
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            setPoints(parsed.points ?? 120);
            setPosts(parsed.posts ?? FALLBACK_POSTS);
            setExchanges(parsed.exchanges ?? []);
            setRank(calcLocalRank(parsed.points ?? 120, (parsed.posts ?? FALLBACK_POSTS).length));
          } catch {
            // ignore
          }
        }
        return;
      }
      try {
        const res = await fetch(`${API_BASE}/api/state`);
        if (res.ok) {
          const data = await res.json();
          setPoints(data.points);
          setItems(data.items || FALLBACK_ITEMS);
          setPosts(data.posts || FALLBACK_POSTS);
          setExchanges(data.exchanges || []);
          setRank(data.rank);
        }
      } catch {
        // Fallback silently to local mode
      }
    };
    fetchInitial();
  }, []);

  const persistLocal = (nextPoints: number, nextPosts: PostItem[], nextExchanges: ExchangeRecord[]) => {
    localStorage.setItem(
      'design_happiness_local',
      JSON.stringify({ points: nextPoints, posts: nextPosts, exchanges: nextExchanges })
    );
  };

  const handlePressRePositive = async () => {
    setRePositiveLoading(true);
    try {
      if (API_BASE) {
        const res = await fetch(`${API_BASE}/api/re-positive`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ worry: worryInput })
        });
        if (res.ok) {
          const data = await res.json();
          setActivePrompt(data.prompt);
          setPoints(data.points);
          setRank(data.rank);
          setWorryInput('');
          showToast('RASスイッチON！ +10pt 獲得しました✨');
          setRePositiveLoading(false);
          return;
        }
      }

      // Local fallback
      const nextPoints = points + 10;
      const nextRank = calcLocalRank(nextPoints, posts.length);
      if (worryInput.trim()) {
        setActivePrompt({
          situation: `「${worryInput.trim()}」`,
          reframe: `もし、これがポジティブなことだとしたら？――「${worryInput.trim()}」という出来事があるからこそ、自分の本音や新しい選択肢に気づけます。脳のRASスイッチがONになり、心地よいヒントを集め始めました！`
        });
      } else {
        const nextPrompt =
          FALLBACK_PROMPTS[Math.floor(Math.random() * FALLBACK_PROMPTS.length)];
        setActivePrompt(nextPrompt);
      }
      setPoints(nextPoints);
      setRank(nextRank);
      setWorryInput('');
      persistLocal(nextPoints, posts, exchanges);
      showToast('RASスイッチON！ +10pt 獲得しました✨');
    } finally {
      setRePositiveLoading(false);
    }
  };

  const handleCompleteAction = (item: ContentItem) => {
    if (completedIds.includes(item.id)) return;
    const nextPoints = points + item.points;
    const nextRank = calcLocalRank(nextPoints, posts.length);
    setCompletedIds([...completedIds, item.id]);
    setPoints(nextPoints);
    setRank(nextRank);
    persistLocal(nextPoints, posts, exchanges);
    showToast(`体験アクション達成！ +${item.points}pt 獲得しました🎉`);
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitle.trim() || !postComment.trim()) return;

    if (API_BASE) {
      try {
        const res = await fetch(`${API_BASE}/api/posts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            category: postCategory,
            user: postUser,
            title: postTitle,
            comment: postComment
          })
        });
        if (res.ok) {
          const data = await res.json();
          setPosts([data.post, ...posts]);
          setPoints(data.points);
          setRank(data.rank);
          setPostTitle('');
          setPostComment('');
          showToast('アウトプット投稿完了！ +50pt ＆ ランク経験値UP✨');
          return;
        }
      } catch {
        // fallback below
      }
    }

    const nextPoints = points + 50;
    const nextRank = calcLocalRank(nextPoints, posts.length + 1);
    const newPost: PostItem = {
      id: `post-${Date.now()}`,
      category: postCategory,
      user: postUser.trim() || 'Guest',
      rank: nextRank.name,
      title: postTitle.trim(),
      comment: postComment.trim(),
      earnedPoints: 50,
      createdAt: new Date().toLocaleString('ja-JP', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      })
    };
    const nextPosts = [newPost, ...posts];
    setPosts(nextPosts);
    setPoints(nextPoints);
    setRank(nextRank);
    setPostTitle('');
    setPostComment('');
    persistLocal(nextPoints, nextPosts, exchanges);
    showToast('アウトプット投稿完了！ +50pt ＆ ランク経験値UP✨');
  };

  const handleExchange = async (partner: string, cost: number) => {
    if (points < cost) {
      showToast('ポイントがまだ足りません！体験や投稿で貯めよう🌱');
      return;
    }

    if (API_BASE) {
      try {
        const res = await fetch(`${API_BASE}/api/exchange`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ partner, cost })
        });
        if (res.ok) {
          const data = await res.json();
          setPoints(data.points);
          setRank(data.rank);
          setExchanges([data.exchange, ...exchanges]);
          showToast(`${partner}（${cost}pt分）へ交換申請しました🎁`);
          return;
        }
      } catch {
        // fallback below
      }
    }

    const nextPoints = points - cost;
    const nextRank = calcLocalRank(nextPoints, posts.length);
    const record: ExchangeRecord = {
      id: `ex-${Date.now()}`,
      partner,
      cost,
      createdAt: new Date().toLocaleString('ja-JP', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      })
    };
    const nextExchanges = [record, ...exchanges];
    setPoints(nextPoints);
    setRank(nextRank);
    setExchanges(nextExchanges);
    persistLocal(nextPoints, posts, nextExchanges);
    showToast(`${partner}（${cost}pt分）へ交換申請しました🎁`);
  };

  // --- Splash / Launch Screen (5枚目のリングメインビジュアル・PORTFOLIO文字なし) ---
  if (showSplash) {
    return (
      <div className="splash-screen">
        <img
          src="/images/hero_ring.jpg"
          alt="幸せをデザインする メインビジュアル"
          className="splash-bg"
        />
        <div className="splash-overlay">
          <div className="splash-badge">Recovery 💚 × Reboot 🩷 × Relief 💜</div>
          <h1 className="splash-title">幸せをデザインする。</h1>
          <p className="splash-subtitle">
            食べるものも、ときめくものも、目指すものも、十人十色のグラデーション。
            <br />
            自分の幸せを自分で選ぶ感覚を楽しもう。
          </p>
          <button className="splash-enter-btn" onClick={() => setShowSplash(false)}>
            <span>アプリをはじめる</span>
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    );
  }

  const filteredItems = items.filter((item) => item.category === selectedCategory);

  return (
    <div className="app-shell">
      {toastMessage && <div className="toast-banner">{toastMessage}</div>}

      {/* Top Header */}
      <header className="top-header">
        <div className="brand-area" onClick={() => setShowSplash(true)} title="起動画面を見る">
          <span className="brand-dot" />
          <div>
            <div className="brand-name">幸せをデザインする。</div>
            <div className="brand-sub">Design Your Own Happiness</div>
          </div>
        </div>

        <div className="status-pills">
          <div className="rank-pill">
            <Award size={14} />
            <span>
              Lv.{rank.level} {rank.name}
            </span>
          </div>
          <div className="point-pill" onClick={() => setActiveTab('points')}>
            <Sparkles size={14} />
            <strong>{points} pt</strong>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="main-container">
        {activeTab === 'home' && (
          <>
            {/* Hero Visual Card (5枚目ビジュアル・文字なしベース + アプリ導入) */}
            <section className="hero-card">
              <img src="/images/hero_ring.jpg" alt="メインビジュアル" className="hero-card-img" />
              <div className="hero-card-content">
                <p className="hero-eyebrow">10代から働く世代へ贈るライフデザイン</p>
                <h2>
                  自分の幸せを、
                  <br />
                  自分で選んで育てる。
                </h2>
                <p className="hero-copy">
                  インプットして「へ〜」で終わらず、体験・経験・実験してアウトプット。毎日を晴れやかLovelyに。
                </p>
              </div>
            </section>

            {/* Re_Positive ぷっくりボタン＆ハートWi-Fiセクション */}
            <section className="repositive-card">
              <div className="repositive-header">
                <img
                  src="/images/heart_wifi.jpg"
                  alt="Re_Positive ハートWi-Fi"
                  className="heart-wifi-thumb"
                />
                <div>
                  <span className="mini-tag">脳科学（RAS）× 行動心理</span>
                  <h3>Re_Positive — ポジティブを再定義する。</h3>
                  <p className="repositive-lead">
                    「もし、これがポジティブなことだとしたら？」と脳に問いかけて視点を切り替えよう。
                  </p>
                </div>
              </div>

              <div className="repositive-input-row">
                <input
                  type="text"
                  value={worryInput}
                  onChange={(e) => setWorryInput(e.target.value)}
                  placeholder="モヤモヤや出来事を入力（空欄のまま押してもOK！）"
                />
              </div>

              {/* 4枚目のぷっくりツヤ感 Re_Positive ボタン */}
              <button
                type="button"
                className="puffy-repositive-btn"
                onClick={handlePressRePositive}
                disabled={rePositiveLoading}
              >
                <img
                  src="/images/re_positive_btn.png"
                  alt="Re_Positive ボタン"
                  className="puffy-btn-image"
                />
                <span className="puffy-btn-caption">
                  {rePositiveLoading ? '視点を切り替え中...' : 'タップしてRASスイッチを押す（+10pt）'}
                </span>
              </button>

              <div className="reframe-box">
                <div className="reframe-situation">
                  <RefreshCw size={14} />
                  <span>{activePrompt.situation}</span>
                </div>
                <p className="reframe-text">{activePrompt.reframe}</p>
              </div>
            </section>

            {/* 3つの柱（💚食べるもの / 🩷ときめくもの / 💜目指すもの） */}
            <section className="pillars-section">
              <div className="section-heading">
                <h3>今日のグラデーションを選ぶ</h3>
                <span>3つのジャンルをバランスよく取り入れよう</span>
              </div>

              <div className="pillar-tabs">
                {(Object.keys(CATEGORY_META) as CategoryKey[]).map((key) => {
                  const meta = CATEGORY_META[key];
                  const isActive = selectedCategory === key;
                  return (
                    <button
                      key={key}
                      className={`pillar-tab ${isActive ? 'active' : ''}`}
                      style={
                        isActive
                          ? { borderColor: meta.color, backgroundColor: meta.softBg }
                          : undefined
                      }
                      onClick={() => setSelectedCategory(key)}
                    >
                      <span className="pillar-emoji">{meta.emoji}</span>
                      <span className="pillar-label">{meta.label}</span>
                      <span className="pillar-en">{meta.english}</span>
                    </button>
                  );
                })}
              </div>

              <p className="pillar-desc">{CATEGORY_META[selectedCategory].desc}</p>

              <div className="cards-grid">
                {filteredItems.map((item) => {
                  const isDone = completedIds.includes(item.id);
                  return (
                    <article key={item.id} className="content-card">
                      <div className="card-top">
                        <span
                          className="card-tag"
                          style={{
                            color: item.accent,
                            backgroundColor: `${item.accent}18`
                          }}
                        >
                          {item.tag}
                        </span>
                        <span className="card-badge">{item.badge}</span>
                      </div>
                      <h4>{item.title}</h4>
                      <p className="card-subtitle">{item.subtitle}</p>
                      <p className="card-desc">{item.description}</p>
                      <div className="card-footer">
                        <span className="card-pt">体験達成 +{item.points}pt</span>
                        <button
                          className={`action-btn ${isDone ? 'done' : ''}`}
                          style={!isDone ? { backgroundColor: item.accent } : undefined}
                          onClick={() => handleCompleteAction(item)}
                          disabled={isDone}
                        >
                          {isDone ? (
                            <>
                              <CheckCircle2 size={15} />
                              <span>体験済み！</span>
                            </>
                          ) : (
                            <span>やってみる！</span>
                          )}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {activeTab === 'column' && (
          <section className="column-view">
            <article className="editorial-card">
              <span className="editorial-label">MAIN COLUMN｜コンセプト</span>
              <h2>「幸せをデザインする」って、どういうこと？</h2>
              <p>
                学校や社会では、勉強や仕事のスキルを学ぶ機会はたくさんあっても、「自分の心をどう整えるか」「どんな幸せを選んでいくか」を学ぶ時間は意外と少ないもの。だからこそ、10代から働く世代まで、一人で悩みを抱え込んでしまうことがあります。
              </p>
              <p>
                このアプリが大切にしているのは、<strong>【幸せをデザインする】</strong>という考え方。
                食べるもの（💚）、ときめくもの（🩷）、目指すもの（💜）――人の幸せは十人十色のグラデーションです。自分の幸せを自分で選んでいく感覚を楽しみながら、生き生きと毎日を晴れやかLovelyに生きていけますように。
              </p>
              <div className="cycle-box">
                <strong>🌱 インプットから「体験・経験・実験」へ</strong>
                <p>
                  記事を読んで「へ〜」で終わらず、実際にレシピを作ったり、イベントに参加したり、学んだことをアウトプットすることでポイントが貯まり、ランクアップ！豊かな感情体験を重ねて人生の充実感を高めます。
                </p>
              </div>
            </article>

            <article className="editorial-card repositive-editorial">
              <div className="editorial-split">
                <img
                  src="/images/heart_wifi.jpg"
                  alt="Re_Positive ハートWi-Fi"
                  className="editorial-wifi-img"
                />
                <div>
                  <span className="editorial-label">ANOTHER COLUMN｜脳科学 × 行動心理</span>
                  <h2>Re_Positive — ポジティブを再定義する。</h2>
                  <p className="quote-highlight">「もし、これがポジティブなことだとしたら？」</p>
                </div>
              </div>
              <p>
                そんな問いを自分の脳に投げかけると、脳は自動的に新しい視点や可能性を探し始めます。まるでAIに質問するように、いつもの出来事を別の角度から捉え直す。
              </p>
              <p>
                脳幹にある<strong>RAS（網様体賦活系）</strong>には、膨大な情報の中から「自分が意識を向けた情報」を選別して集める働きがあります。無理に答えを出そうと頑張るのではなく、脳が答えを見つけるための<strong>「スイッチ」</strong>を押すこと。それがRe_Positiveです。
              </p>
              <p>
                たとえば「満員電車」という一見ネガティブな状況も、「隣にいる人は、あの美味しい新商品のデザートを企画した人かもしれない」「自分が住むマンションを管理してくれている人かもしれない」と視点が変わることで、自然と穏やかな気持ちへ切り替わります。
              </p>
            </article>
          </section>
        )}

        {activeTab === 'output' && (
          <section className="output-view">
            <div className="section-heading">
              <h3>体験・実験をアウトプットする</h3>
              <span>写真やコメントを投稿すると +50pt ＆ ランクアップ！</span>
            </div>

            <form className="post-form" onSubmit={handleCreatePost}>
              <div className="form-row">
                <label>
                  ニックネーム
                  <input
                    type="text"
                    value={postUser}
                    onChange={(e) => setPostUser(e.target.value)}
                    placeholder="例: Tomo.H"
                  />
                </label>
                <label>
                  ジャンル
                  <select
                    value={postCategory}
                    onChange={(e) => setPostCategory(e.target.value as CategoryKey)}
                  >
                    <option value="food">💚 食べるもの（食活・脳活・美活・健活）</option>
                    <option value="spark">🩷 ときめくもの（美容・ピラティス・トレンド）</option>
                    <option value="goal">💜 目指すもの（資産形成・朝活・読書・極み）</option>
                  </select>
                </label>
              </div>

              <label>
                やってみたこと・学んだこと（タイトル）
                <input
                  type="text"
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  placeholder="例: サーモンとアボカドのポキボウルを作った！"
                  required
                />
              </label>

              <label>
                気づき・感情のメモ（アウトプット）
                <textarea
                  rows={3}
                  value={postComment}
                  onChange={(e) => setPostComment(e.target.value)}
                  placeholder="実際に体験してみてどう感じた？どんな発見があった？"
                  required
                />
              </label>

              <button type="submit" className="submit-post-btn">
                <Send size={16} />
                <span>アウトプットを投稿して +50pt 獲得</span>
              </button>
            </form>

            <div className="posts-feed">
              {posts.map((post) => {
                const meta = CATEGORY_META[post.category] || CATEGORY_META.food;
                return (
                  <article key={post.id} className="feed-card">
                    <div className="feed-top">
                      <span
                        className="feed-cat"
                        style={{ backgroundColor: meta.softBg, color: meta.color }}
                      >
                        {meta.emoji} {meta.label}
                      </span>
                      <span className="feed-meta">
                        {post.user}（{post.rank}）・{post.createdAt}
                      </span>
                    </div>
                    <h4>{post.title}</h4>
                    <p>{post.comment}</p>
                    <div className="feed-pt">+{post.earnedPoints}pt 獲得</div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {activeTab === 'points' && (
          <section className="points-view">
            <div className="wallet-card">
              <div>
                <span className="wallet-label">現在の保有ポイント</span>
                <div className="wallet-balance">{points} pt</div>
                <div className="wallet-rank">
                  現在のランク：<strong>{rank.name}</strong>
                  {rank.next !== null && `（次のランクまであと ${rank.next}pt 分の活動）`}
                </div>
              </div>
              <Gift size={40} className="wallet-icon" />
            </div>

            <div className="section-heading">
              <h3>提携ポイントに交換する</h3>
              <span>貯めたポイントで本やコスメを買ったり、レストランへ出かけよう！</span>
            </div>

            <div className="partners-grid">
              {POINT_PARTNERS.map((p) => (
                <div key={p.name} className="partner-card">
                  <div>
                    <h4>{p.name}</h4>
                    <p>{p.tag}</p>
                  </div>
                  <button
                    className="exchange-btn"
                    onClick={() => handleExchange(p.name, p.cost)}
                    disabled={points < p.cost}
                  >
                    {p.cost}pt で交換
                  </button>
                </div>
              ))}
            </div>

            {exchanges.length > 0 && (
              <div className="exchange-history">
                <h4>交換履歴</h4>
                {exchanges.map((ex) => (
                  <div key={ex.id} className="history-row">
                    <span>
                      {ex.partner}（-{ex.cost}pt）
                    </span>
                    <small>{ex.createdAt}</small>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="bottom-nav">
        <button
          className={activeTab === 'home' ? 'active' : ''}
          onClick={() => setActiveTab('home')}
        >
          <Heart size={20} />
          <span>ホーム</span>
        </button>
        <button
          className={activeTab === 'column' ? 'active' : ''}
          onClick={() => setActiveTab('column')}
        >
          <BookOpen size={20} />
          <span>コラム</span>
        </button>
        <button
          className={activeTab === 'output' ? 'active' : ''}
          onClick={() => setActiveTab('output')}
        >
          <Utensils size={20} />
          <span>アウトプット</span>
        </button>
        <button
          className={activeTab === 'points' ? 'active' : ''}
          onClick={() => setActiveTab('points')}
        >
          <Compass size={20} />
          <span>ポイント交換</span>
        </button>
      </nav>
    </div>
  );
}
