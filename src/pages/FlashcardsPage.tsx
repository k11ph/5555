import React, { useState, useEffect } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Plus,
  Edit2,
  Trash2,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Folder,
  Tag,
  Check,
  X,
  Brain,
  Sparkles,
  Play,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface Flashcard {
  id: string;
  front: string;
  back: string;
  deckId: string;
  difficulty: 'easy' | 'medium' | 'hard' | 'forgot';
  reviewCount: number;
  lastReviewed?: string;
  nextReview?: string;
}

interface Deck {
  id: string;
  name: string;
  tags: string[];
  cardCount: number;
  color: string;
}

const FlashcardsPage: React.FC = () => {
  const [decks, setDecks] = useState<Deck[]>(() => {
    const saved = localStorage.getItem('krony-decks');
    return saved ? JSON.parse(saved) : [];
  });

  const [cards, setCards] = useState<Flashcard[]>(() => {
    const saved = localStorage.getItem('krony-flashcards');
    return saved ? JSON.parse(saved) : [];
  });

  const [selectedDeck, setSelectedDeck] = useState<Deck | null>(null);
  const [activeDeckId, setActiveDeckId] = useState<string | null>(null); // For operations without viewing
  const [studyMode, setStudyMode] = useState(false);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showDeckDialog, setShowDeckDialog] = useState(false);
  const [showCardDialog, setShowCardDialog] = useState(false);
  const [showQuickAddDialog, setShowQuickAddDialog] = useState(false);
  const [editingDeck, setEditingDeck] = useState<Deck | null>(null);
  const [editingCard, setEditingCard] = useState<Flashcard | null>(null);
  const [returnToGrid, setReturnToGrid] = useState(false); // Track if we should return to grid after study

  const [deckForm, setDeckForm] = useState({ name: '', tags: '', color: 'hsl(200, 80%, 50%)' });
  const [cardForm, setCardForm] = useState({ front: '', back: '' });

  useEffect(() => {
    localStorage.setItem('krony-decks', JSON.stringify(decks));
  }, [decks]);

  useEffect(() => {
    localStorage.setItem('krony-flashcards', JSON.stringify(cards));
  }, [cards]);

  const deckColors = [
    'hsl(200, 80%, 50%)',
    'hsl(270, 70%, 55%)',
    'hsl(150, 60%, 45%)',
    'hsl(30, 80%, 50%)',
    'hsl(0, 70%, 55%)',
    'hsl(180, 70%, 45%)',
  ];

  const getDeckCards = (deckId: string) => cards.filter(c => c.deckId === deckId);

  const handleSaveDeck = () => {
    if (!deckForm.name.trim()) {
      toast.error('يرجى إدخال اسم المجموعة');
      return;
    }

    if (editingDeck) {
      setDecks(decks.map(d =>
        d.id === editingDeck.id
          ? { ...d, name: deckForm.name, tags: deckForm.tags.split(',').map(t => t.trim()).filter(Boolean), color: deckForm.color }
          : d
      ));
      toast.success('تم تحديث المجموعة');
    } else {
      const newDeck: Deck = {
        id: Date.now().toString(),
        name: deckForm.name,
        tags: deckForm.tags.split(',').map(t => t.trim()).filter(Boolean),
        color: deckForm.color,
        cardCount: 0,
      };
      setDecks([...decks, newDeck]);
      toast.success('تمت إضافة المجموعة');
    }

    setShowDeckDialog(false);
    setDeckForm({ name: '', tags: '', color: 'hsl(200, 80%, 50%)' });
    setEditingDeck(null);
  };

  const handleSaveCard = () => {
    if (!cardForm.front.trim() || !cardForm.back.trim()) {
      toast.error('يرجى ملء كلا الوجهين');
      return;
    }

    // Use activeDeckId if set (from quick add), otherwise selectedDeck
    const targetDeckId = activeDeckId || selectedDeck?.id;

    if (!targetDeckId) return;

    if (editingCard) {
      setCards(cards.map(c =>
        c.id === editingCard.id
          ? { ...c, front: cardForm.front, back: cardForm.back }
          : c
      ));
      toast.success('تم تحديث البطاقة');
    } else {
      const newCard: Flashcard = {
        id: Date.now().toString(),
        front: cardForm.front,
        back: cardForm.back,
        deckId: targetDeckId,
        difficulty: 'medium',
        reviewCount: 0,
      };
      setCards([...cards, newCard]);
      setDecks(decks.map(d =>
        d.id === targetDeckId ? { ...d, cardCount: d.cardCount + 1 } : d
      ));
      toast.success('تمت إضافة البطاقة');
    }

    setShowCardDialog(false);
    setShowQuickAddDialog(false);
    setCardForm({ front: '', back: '' });
    setEditingCard(null);
    setActiveDeckId(null);
  };

  const handleQuickAddCard = (deckId: string) => {
    setActiveDeckId(deckId); // Set operation target without opening view
    setShowQuickAddDialog(true);
  };

  const handleDeleteDeck = (deckId: string) => {
    setDecks(decks.filter(d => d.id !== deckId));
    setCards(cards.filter(c => c.deckId !== deckId));
    toast.success('تم حذف المجموعة');
  };

  const handleDeleteCard = (cardId: string) => {
    const card = cards.find(c => c.id === cardId);
    if (card) {
      setCards(cards.filter(c => c.id !== cardId));
      setDecks(decks.map(d =>
        d.id === card.deckId ? { ...d, cardCount: Math.max(0, d.cardCount - 1) } : d
      ));
      toast.success('تم حذف البطاقة');
    }
  };

  const startStudy = (deck?: Deck, fromGrid = false) => {
    const targetDeck = deck || selectedDeck;
    if (!targetDeck) return;
    const deckCards = getDeckCards(targetDeck.id);
    if (deckCards.length === 0) {
      toast.error('لا توجد بطاقات في هذه المجموعة');
      return;
    }

    // Always set selectedDeck for study mode logic relying on it
    setSelectedDeck(targetDeck);

    // Track if we should return to grid when exiting
    setReturnToGrid(fromGrid);

    setCurrentCardIndex(0);
    setIsFlipped(false);
    setStudyMode(true);
  };

  const exitStudyMode = () => {
    setStudyMode(false);
    if (returnToGrid) {
      setSelectedDeck(null);
      setReturnToGrid(false);
    }
  }

  const handleDifficultyRating = (difficulty: Flashcard['difficulty']) => {
    const deckCards = getDeckCards(selectedDeck!.id);
    const currentCard = deckCards[currentCardIndex];

    setCards(cards.map(c =>
      c.id === currentCard.id
        ? {
          ...c,
          difficulty,
          reviewCount: c.reviewCount + 1,
          lastReviewed: new Date().toISOString(),
        }
        : c
    ));

    // Move to next card
    if (currentCardIndex < deckCards.length - 1) {
      setCurrentCardIndex(currentCardIndex + 1);
      setIsFlipped(false);
    } else {
      toast.success('أحسنت! أكملت جميع البطاقات 🎉');
      exitStudyMode();
    }
  };

  const currentDeckCards = selectedDeck ? getDeckCards(selectedDeck.id) : [];
  const currentCard = studyMode ? currentDeckCards[currentCardIndex] : null;

  if (studyMode && currentCard && selectedDeck) {
    return (
      <MainLayout>
        <div className="max-w-2xl mx-auto space-y-8">
          {/* Header */}
          <div className="flex items-center justify-between">
            <Button variant="ghost" onClick={exitStudyMode}>
              <ChevronRight className="w-5 h-5 ml-1" />
              العودة
            </Button>
            <div className="text-center">
              <h2 className="font-semibold">{selectedDeck.name}</h2>
              <p className="text-sm text-muted-foreground">
                {currentCardIndex + 1} / {currentDeckCards.length}
              </p>
            </div>
            <div className="w-20" />
          </div>

          {/* Progress */}
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary to-accent transition-all duration-300"
              style={{ width: `${((currentCardIndex + 1) / currentDeckCards.length) * 100}%` }}
            />
          </div>

          {/* Card */}
          <div
            className="relative h-80 cursor-pointer perspective-1000"
            onClick={() => setIsFlipped(!isFlipped)}
          >
            <div
              className={cn(
                'absolute inset-0 glass-card neon-border p-8 flex items-center justify-center text-center transition-all duration-500 backface-hidden',
                isFlipped && 'rotate-y-180 opacity-0'
              )}
            >
              <div>
                <Brain className="w-8 h-8 text-primary mx-auto mb-4 animate-pulse" />
                <p className="text-2xl font-medium">{currentCard.front}</p>
                <p className="text-sm text-muted-foreground mt-4">اضغط لقلب البطاقة</p>
              </div>
            </div>

            <div
              className={cn(
                'absolute inset-0 glass-card neon-border p-8 flex items-center justify-center text-center transition-all duration-500 backface-hidden',
                !isFlipped && '-rotate-y-180 opacity-0'
              )}
              style={{ backgroundColor: `${selectedDeck.color}10` }}
            >
              <div>
                <Sparkles className="w-8 h-8 text-accent mx-auto mb-4" />
                <p className="text-2xl font-medium">{currentCard.back}</p>
              </div>
            </div>
          </div>

          {/* Difficulty Rating */}
          {isFlipped && (
            <div className="animate-fade-in">
              <p className="text-center text-muted-foreground mb-4">كيف كانت هذه البطاقة؟</p>
              <div className="grid grid-cols-4 gap-3">
                <Button
                  variant="outline"
                  onClick={() => handleDifficultyRating('forgot')}
                  className="flex-col h-auto py-4 border-red-500/50 hover:bg-red-500/10"
                >
                  <X className="w-6 h-6 text-red-500 mb-1" />
                  <span className="text-sm">لم أتذكر</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleDifficultyRating('hard')}
                  className="flex-col h-auto py-4 border-orange-500/50 hover:bg-orange-500/10"
                >
                  <span className="text-2xl mb-1">😓</span>
                  <span className="text-sm">صعب</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleDifficultyRating('medium')}
                  className="flex-col h-auto py-4 border-yellow-500/50 hover:bg-yellow-500/10"
                >
                  <span className="text-2xl mb-1">🤔</span>
                  <span className="text-sm">متوسط</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleDifficultyRating('easy')}
                  className="flex-col h-auto py-4 border-green-500/50 hover:bg-green-500/10"
                >
                  <Check className="w-6 h-6 text-green-500 mb-1" />
                  <span className="text-sm">سهل</span>
                </Button>
              </div>
            </div>
          )}
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold gradient-text">فلاش كارد</h1>
            <p className="text-muted-foreground">راجع وثبّت معلوماتك</p>
          </div>

          <Dialog open={showDeckDialog} onOpenChange={(open) => {
            setShowDeckDialog(open);
            if (!open) {
              setDeckForm({ name: '', tags: '', color: 'hsl(200, 80%, 50%)' });
              setEditingDeck(null);
            }
          }}>
            <DialogTrigger asChild>
              <Button className="neon-glow-subtle">
                <Plus className="w-5 h-5 ml-2" />
                مجموعة جديدة
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingDeck ? 'تعديل المجموعة' : 'إضافة مجموعة جديدة'}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">اسم المجموعة</label>
                  <Input
                    value={deckForm.name}
                    onChange={(e) => setDeckForm({ ...deckForm, name: e.target.value })}
                    placeholder="مثال: مفردات إنجليزية..."
                    dir="rtl"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">الوسوم (مفصولة بفاصلة)</label>
                  <Input
                    value={deckForm.tags}
                    onChange={(e) => setDeckForm({ ...deckForm, tags: e.target.value })}
                    placeholder="إنجليزي, مفردات, مستوى 1"
                    dir="rtl"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">اللون</label>
                  <div className="flex gap-2">
                    {deckColors.map((c) => (
                      <button
                        key={c}
                        onClick={() => setDeckForm({ ...deckForm, color: c })}
                        className={cn(
                          'w-10 h-10 rounded-lg transition-transform',
                          deckForm.color === c ? 'scale-110 ring-2 ring-white' : ''
                        )}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
                <Button onClick={handleSaveDeck} className="w-full neon-glow-subtle">
                  {editingDeck ? 'حفظ التغييرات' : 'إضافة المجموعة'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Quick Add Card Dialog */}
        <Dialog open={showQuickAddDialog} onOpenChange={(open) => {
          setShowQuickAddDialog(open);
          if (!open) {
            setCardForm({ front: '', back: '' });
            setActiveDeckId(null);
          }
        }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>إضافة بطاقة سريعة {activeDeckId && decks.find(d => d.id === activeDeckId)?.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <label className="text-sm font-medium mb-2 block">السؤال</label>
                <Textarea
                  value={cardForm.front}
                  onChange={(e) => setCardForm({ ...cardForm, front: e.target.value })}
                  placeholder="السؤال أو المصطلح..."
                  rows={3}
                  dir="rtl"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">الإجابة</label>
                <Textarea
                  value={cardForm.back}
                  onChange={(e) => setCardForm({ ...cardForm, back: e.target.value })}
                  placeholder="الإجابة أو الشرح..."
                  rows={3}
                  dir="rtl"
                />
              </div>
              <Button onClick={handleSaveCard} className="w-full neon-glow-subtle">
                إضافة البطاقة
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Selected Deck View */}
        {selectedDeck && !studyMode ? (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <Button variant="ghost" onClick={() => setSelectedDeck(null)}>
                <ChevronRight className="w-5 h-5 ml-1" />
                العودة
              </Button>
              <div
                className="flex-1 glass-card p-4"
                style={{ borderRightWidth: '4px', borderRightColor: selectedDeck.color }}
              >
                <h2 className="text-xl font-semibold">{selectedDeck.name}</h2>
                <p className="text-sm text-muted-foreground">
                  {currentDeckCards.length} بطاقة
                </p>
              </div>
              <Button onClick={() => startStudy()} className="neon-glow-subtle">
                <Brain className="w-5 h-5 ml-2" />
                ابدأ المراجعة
              </Button>
            </div>

            {/* Add Card */}
            <Dialog open={showCardDialog} onOpenChange={(open) => {
              setShowCardDialog(open);
              if (!open) {
                setCardForm({ front: '', back: '' });
                setEditingCard(null);
              }
            }}>
              <DialogTrigger asChild>
                <Button variant="outline" className="w-full border-dashed">
                  <Plus className="w-5 h-5 ml-2" />
                  إضافة بطاقة جديدة
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editingCard ? 'تعديل البطاقة' : 'إضافة بطاقة جديدة'}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 mt-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">الوجه الأمامي (السؤال)</label>
                    <Textarea
                      value={cardForm.front}
                      onChange={(e) => setCardForm({ ...cardForm, front: e.target.value })}
                      placeholder="السؤال أو المصطلح..."
                      rows={3}
                      dir="rtl"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-2 block">الوجه الخلفي (الإجابة)</label>
                    <Textarea
                      value={cardForm.back}
                      onChange={(e) => setCardForm({ ...cardForm, back: e.target.value })}
                      placeholder="الإجابة أو الشرح..."
                      rows={3}
                      dir="rtl"
                    />
                  </div>
                  <Button onClick={handleSaveCard} className="w-full neon-glow-subtle">
                    {editingCard ? 'حفظ التغييرات' : 'إضافة البطاقة'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            {/* Cards Grid */}
            {currentDeckCards.length === 0 ? (
              <div className="glass-card p-12 text-center">
                <Folder className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">لا توجد بطاقات</h3>
                <p className="text-muted-foreground">ابدأ بإضافة بطاقتك الأولى</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {currentDeckCards.map((card, index) => (
                  <div
                    key={card.id}
                    className="glass-card p-4 card-hover animate-fade-in"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <div className="flex justify-between items-start mb-3">
                      <span className="text-xs px-2 py-1 rounded bg-primary/20 text-primary">
                        السؤال
                      </span>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="w-8 h-8"
                          onClick={() => {
                            setEditingCard(card);
                            setCardForm({ front: card.front, back: card.back });
                            setShowCardDialog(true);
                          }}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="w-8 h-8 text-destructive"
                          onClick={() => handleDeleteCard(card.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    <p className="font-medium mb-3">{card.front}</p>
                    <div className="pt-3 border-t border-border">
                      <span className="text-xs text-muted-foreground">الإجابة:</span>
                      <p className="text-sm text-muted-foreground mt-1">{card.back}</p>
                    </div>
                    {card.reviewCount > 0 && (
                      <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                        <RotateCcw className="w-3 h-3" />
                        تمت مراجعته {card.reviewCount} مرة
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : !studyMode ? (
          /* Decks Grid */
          <>
            {decks.length === 0 ? (
              <div className="glass-card p-12 text-center">
                <Folder className="w-20 h-20 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">لا توجد مجموعات بعد</h3>
                <p className="text-muted-foreground mb-4">أنشئ مجموعتك الأولى وابدأ المراجعة</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {decks.map((deck, index) => (
                  <div
                    key={deck.id}
                    className="glass-card p-5 card-hover animate-fade-in group relative"
                    style={{
                      animationDelay: `${index * 50}ms`,
                      borderTopWidth: '4px',
                      borderTopColor: deck.color,
                    }}
                  >
                    {/* Quick actions */}
                    <div className="absolute top-3 left-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="w-8 h-8"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingDeck(deck);
                          setDeckForm({
                            name: deck.name,
                            tags: deck.tags.join(', '),
                            color: deck.color,
                          });
                          setShowDeckDialog(true);
                        }}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="w-8 h-8 text-destructive"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteDeck(deck.id);
                        }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>

                    <div
                      className="cursor-pointer"
                      onClick={() => setSelectedDeck(deck)}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div
                          className="w-12 h-12 rounded-xl flex items-center justify-center"
                          style={{ backgroundColor: `${deck.color}20` }}
                        >
                          <Folder className="w-6 h-6" style={{ color: deck.color }} />
                        </div>
                      </div>
                      <h3 className="font-semibold text-lg mb-1">{deck.name}</h3>
                      <p className="text-sm text-muted-foreground mb-3">
                        {getDeckCards(deck.id).length} بطاقة
                      </p>
                      {deck.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-4">
                          {deck.tags.map((tag) => (
                            <span
                              key={tag}
                              className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Quick action buttons */}
                    <div className="flex gap-2 pt-3 border-t border-border">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          startStudy(deck, true); // Mark as starting from grid
                        }}
                      >
                        <Play className="w-4 h-4 ml-1" />
                        ابدأ المراجعة
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="shrink-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleQuickAddCard(deck.id);
                        }}
                      >
                        <Plus className="w-5 h-5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : null}
      </div>
    </MainLayout>
  );
};

export default FlashcardsPage;