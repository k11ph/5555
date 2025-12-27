import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCart, Product } from '@/contexts/CartContext';
import {
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  Package,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// Product database - 15 study supplies
const PRODUCTS: Product[] = [
  {
    id: '1',
    name: 'دفتر A4 سلك 200 ورقة',
    description: 'دفتر بسلك معدني، أوراق عالية الجودة، مسطر، مثالي للجامعة',
    price: 75,
    image: 'https://images.unsplash.com/photo-1531346132634-cec7987e2d7f?w=400&h=400&fit=crop',
    category: 'قرطاسية',
  },
  {
    id: '2',
    name: 'مجموعة أقلام حبر جاف 10 قطع',
    description: 'أقلام سلسة الكتابة، ألوان متعددة، حبر غير قابل للمحو',
    price: 45,
    image: 'https://images.unsplash.com/photo-1586075010923-2dd4570fb338?w=400&h=400&fit=crop',
    category: 'قرطاسية',
  },
  {
    id: '3',
    name: 'حاسبة علمية Casio FX-991',
    description: 'حاسبة علمية متطورة، 417 وظيفة، شاشة واضحة، معتمدة للامتحانات',
    price: 350,
    image: 'https://images.unsplash.com/photo-1611762687723-cc0921cd5d86?w=400&h=400&fit=crop',
    category: 'أجهزة',
  },
  {
    id: '4',
    name: 'ملفات تنظيم بلاستيكية 12 قسم',
    description: 'منظم ملفات شفاف، 12 جيب، مقاوم للماء، مع أزرار إغلاق',
    price: 65,
    image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=400&h=400&fit=crop',
    category: 'تنظيم',
  },
  {
    id: '5',
    name: 'قلم تحديد فسفوري 6 ألوان',
    description: 'أقلام تحديد ساطعة، حبر لا يجف بسرعة، ألوان واضحة',
    price: 55,
    image: 'https://images.unsplash.com/photo-1590859808308-3d2d9c515b1a?w=400&h=400&fit=crop',
    category: 'قرطاسية',
  },
  {
    id: '6',
    name: 'حقيبة ظهر للابتوب',
    description: 'حقيبة عملية، جيب مبطن للابتوب حتى 15 بوصة، مقاومة للماء',
    price: 450,
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400&h=400&fit=crop',
    category: 'إكسسوارات',
  },
  {
    id: '7',
    name: 'مجموعة مساطر هندسية',
    description: 'طقم 4 قطع: مسطرة، منقلة، مثلثات، بلاستيك شفاف متين',
    price: 40,
    image: 'https://images.unsplash.com/photo-1564410267841-d10c34762e0c?w=400&h=400&fit=crop',
    category: 'أدوات هندسية',
  },
  {
    id: '8',
    name: 'سماعات بلوتوث للدراسة',
    description: 'صوت نقي، عزل للضوضاء، بطارية 20 ساعة، مريحة للاستخدام الطويل',
    price: 599,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop',
    category: 'أجهزة',
  },
  {
    id: '9',
    name: 'لوحة تخطيط شهرية',
    description: 'لوحة بيضاء مغناطيسية مع أقلام وممحاة، تنظيم المهام والمواعيد',
    price: 175,
    image: 'https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?w=400&h=400&fit=crop',
    category: 'تنظيم',
  },
  {
    id: '10',
    name: 'طابعة محمولة بلوتوث',
    description: 'طباعة لاسلكية، صغيرة الحجم، جودة عالية، بطارية قابلة للشحن',
    price: 1299,
    image: 'https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?w=400&h=400&fit=crop',
    category: 'أجهزة',
  },
  {
    id: '11',
    name: 'ستيك ذكريات USB 64GB',
    description: 'سرعة نقل عالية، تصميم معدني متين، ضمان سنتين',
    price: 180,
    image: 'https://images.unsplash.com/photo-1624823183493-ed5832f48f18?w=400&h=400&fit=crop',
    category: 'أجهزة',
  },
  {
    id: '12',
    name: 'دفتر ملاحظات جلد فاخر',
    description: 'غلاف جلدي أنيق، 240 صفحة، ورق كريمي ناعم، مع علامة قراءة',
    price: 125,
    image: 'https://images.unsplash.com/photo-1517842536605-cc78c46cc3ca?w=400&h=400&fit=crop',
    category: 'قرطاسية',
  },
  {
    id: '13',
    name: 'منظم مكتب خشبي',
    description: 'تصميم عصري، 6 أقسام، خشب طبيعي، مثالي لتنظيم الأدوات',
    price: 220,
    image: 'https://images.unsplash.com/photo-1587293852726-70cdb56c2866?w=400&h=400&fit=crop',
    category: 'تنظيم',
  },
  {
    id: '14',
    name: 'مصباح مكتب LED قابل للشحن',
    description: '3 مستويات إضاءة، رقبة مرنة، حماية للعين، يعمل بالشحن USB',
    price: 275,
    image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=400&h=400&fit=crop',
    category: 'إكسسوارات',
  },
  {
    id: '15',
    name: 'ملصقات تحفيزية للدراسة',
    description: 'مجموعة 100 ملصق، عبارات تحفيزية، ألوان جذابة، مقاومة للماء',
    price: 35,
    image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=400&fit=crop',
    category: 'إكسسوارات',
  },
];

const GOVERNORATES = [
  'القاهرة', 'الجيزة', 'الإسكندرية', 'الدقهلية', 'الشرقية', 'القليوبية',
  'كفر الشيخ', 'الغربية', 'المنوفية', 'البحيرة', 'الإسماعيلية', 'بورسعيد',
  'السويس', 'دمياط', 'الفيوم', 'بني سويف', 'المنيا', 'أسيوط', 'سوهاج',
  'قنا', 'أسوان', 'الأقصر', 'البحر الأحمر', 'الوادي الجديد', 'مطروح',
  'شمال سيناء', 'جنوب سيناء',
];

interface CheckoutItem extends Product {
  quantity: number;
}

const StorePage: React.FC = () => {
  const { cartItems, addToCart, removeFromCart, updateQuantity, clearCart, getCartTotal, getCartCount } = useCart();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [checkoutItems, setCheckoutItems] = useState<CheckoutItem[]>([]);

  const [formData, setFormData] = useState({
    fullName: '',
    governorate: '',
    city: '',
    phone1: '',
    phone2: '',
  });

  // Quick buy - opens checkout with single product
  const handleBuyNow = (product: Product) => {
    const existingInCart = cartItems.find(item => item.id === product.id);
    const quantity = existingInCart ? existingInCart.quantity : 1;

    setCheckoutItems([{ ...product, quantity }]);
    setIsCheckoutOpen(true);
  };

  // Add single item to cart from product card
  const handleAddToCart = (product: Product) => {
    addToCart(product);
    toast.success('تمت الإضافة للسلة!');
  };

  // Open checkout with all cart items
  const handleCheckoutFromCart = () => {
    if (cartItems.length === 0) {
      toast.error('السلة فارغة!');
      return;
    }
    setCheckoutItems(cartItems);
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  };

  // Update quantity in checkout
  const updateCheckoutQuantity = (productId: string, newQuantity: number) => {
    if (newQuantity < 1) return;

    setCheckoutItems(prev =>
      prev.map(item =>
        item.id === productId ? { ...item, quantity: newQuantity } : item
      )
    );
  };

  // Add checkout items to cart
  const addCheckoutItemsToCart = () => {
    checkoutItems.forEach(item => {
      // Remove existing and add with new quantity
      removeFromCart(item.id);
      for (let i = 0; i < item.quantity; i++) {
        addToCart(item);
      }
    });
    toast.success(`تمت إضافة ${checkoutItems.length} منتج للسلة!`);
    setIsCheckoutOpen(false);
  };

  const getCheckoutTotal = () => {
    return checkoutItems.reduce((total, item) => total + item.price * item.quantity, 0);
  };

  const getProductQuantity = (productId: string): number => {
    const item = cartItems.find(item => item.id === productId);
    return item ? item.quantity : 0;
  };

  const isFormValid = () => {
    const nameParts = formData.fullName.trim().split(' ').filter(part => part.length > 0);
    const phone1Valid = formData.phone1.trim().length >= 11;
    const phone2Valid = formData.phone2.trim().length >= 11;
    const phonesNotSame = formData.phone1.trim() !== formData.phone2.trim();

    return (
      nameParts.length >= 2 &&
      formData.governorate &&
      formData.city.trim() &&
      phone1Valid &&
      phone2Valid &&
      phonesNotSame
    );
  };

  const generateWhatsAppMessage = () => {
    // Using actual Unicode emojis that work on WhatsApp
    let message = '*طلب جديد*\n\n';
    message += `*الاسم:* ${formData.fullName}\n`;
    message += `*المحافظة:* ${formData.governorate}\n`;
    message += `*المدينة:* ${formData.city}\n\n`;
    message += `*رقم التواصل الاساسي:* ${formData.phone1}\n`;
    message += `*رقم تواصل ثانوي:* ${formData.phone2}\n`;
    message += '\n*تفاصيل الطلب:*\n';

    checkoutItems.forEach((item, index) => {
      message += `${index + 1}. ${item.name} ×${item.quantity} - ${item.price * item.quantity} جنيه\n`;
    });

    message += `\n*الاجمالي:* ${getCheckoutTotal()} جنيه`;

    return encodeURIComponent(message);
  };

  const handleSubmitOrder = () => {
    if (!isFormValid()) {
      if (formData.phone1.trim() === formData.phone2.trim() && formData.phone1.trim()) {
        toast.error('رقمي التليفون يجب أن يكونا مختلفين');
      } else {
        toast.error('يرجى ملء جميع الحقول المطلوبة بشكل صحيح');
      }
      return;
    }

    const message = generateWhatsAppMessage();
    const whatsappUrl = `https://wa.me/201032260866?text=${message}`;

    window.open(whatsappUrl, '_blank');

    setFormData({
      fullName: '',
      governorate: '',
      city: '',
      phone1: '',
      phone2: '',
    });

    // Clear cart items that were in checkout
    checkoutItems.forEach(item => removeFromCart(item.id));

    setCheckoutItems([]);
    setIsCheckoutOpen(false);
    toast.success('تم إرسال طلبك! سيتم التواصل معك قريباً');
  };

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8 px-4 sm:px-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold gradient-text mb-2">متجر كروني</h1>
            <p className="text-sm sm:text-base text-muted-foreground">أدوات دراسية عالية الجودة لتحقيق النجاح</p>
          </div>

          <Button
            onClick={() => setIsCartOpen(true)}
            className="relative neon-glow-subtle gap-2 w-full sm:w-auto"
            size="lg"
          >
            <ShoppingCart className="w-5 h-5" />
            <span className="hidden sm:inline">السلة</span>
            {getCartCount() > 0 && (
              <span className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full text-xs flex items-center justify-center font-bold animate-pulse">
                {getCartCount()}
              </span>
            )}
          </Button>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {PRODUCTS.map((product, index) => {
            const quantity = getProductQuantity(product.id);
            return (
              <div
                key={product.id}
                className="glass-card overflow-hidden card-hover animate-fade-in group"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                {/* Product Image */}
                <div className="relative h-48 sm:h-56 overflow-hidden bg-muted/30">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  <div className="absolute top-3 right-3 px-2 sm:px-3 py-1 rounded-full bg-primary/90 text-white text-xs font-bold">
                    {product.category}
                  </div>
                  {quantity > 0 && (
                    <div className="absolute top-3 left-3 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-green-500 text-white flex items-center justify-center font-bold text-base sm:text-lg shadow-lg">
                      {quantity}
                    </div>
                  )}
                </div>

                {/* Product Info */}
                <div className="p-4 sm:p-5 space-y-3">
                  <h3 className="font-bold text-base sm:text-lg line-clamp-1">{product.name}</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 min-h-[35px] sm:min-h-[40px]">
                    {product.description}
                  </p>

                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xl sm:text-2xl font-bold text-primary">
                      {product.price} <span className="text-sm sm:text-base">ج.م</span>
                    </span>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <Button
                      onClick={() => handleBuyNow(product)}
                      className="flex-1 gap-2 neon-glow-subtle h-10 sm:h-11 text-sm sm:text-base"
                    >
                      <Package className="w-4 h-4" />
                      اشتري الآن
                    </Button>
                    <Button
                      onClick={() => handleAddToCart(product)}
                      variant="outline"
                      size="icon"
                      className="h-10 w-10 sm:h-11 sm:w-11 shrink-0"
                    >
                      <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Cart Modal */}
      <Dialog open={isCartOpen} onOpenChange={setIsCartOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] sm:max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl sm:text-2xl">
              <ShoppingBag className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
              سلة المشتريات
            </DialogTitle>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {getCartCount()} منتج في السلة
            </p>
          </DialogHeader>

          {cartItems.length === 0 ? (
            <div className="py-12 sm:py-16 text-center">
              <ShoppingCart className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-4 text-muted-foreground opacity-30" />
              <p className="text-base sm:text-lg text-muted-foreground">السلة فارغة</p>
              <p className="text-xs sm:text-sm text-muted-foreground mt-2">ابدأ بإضافة المنتجات</p>
            </div>
          ) : (
            <div className="space-y-4">
              {cartItems.map((item) => (
                <div
                  key={item.id}
                  className="flex gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl bg-gradient-to-l from-primary/5 to-transparent border border-border hover:border-primary/30 transition-all"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl object-cover shadow-md shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-sm sm:text-base line-clamp-1 mb-1">{item.name}</h4>
                    <p className="text-primary font-bold text-base sm:text-lg mb-2 sm:mb-3">
                      {item.price} ج.م
                    </p>
                    <div className="flex items-center gap-2">
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      >
                        <Minus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      </Button>
                      <span className="text-sm sm:text-base font-bold w-8 sm:w-10 text-center">
                        {item.quantity}
                      </span>
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      >
                        <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg mr-auto text-destructive hover:bg-destructive/10"
                        onClick={() => removeFromCart(item.id)}
                      >
                        <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs text-muted-foreground">الإجمالي</p>
                    <p className="text-lg sm:text-xl font-bold text-primary">
                      {item.price * item.quantity}
                    </p>
                  </div>
                </div>
              ))}

              <div className="border-t pt-4 space-y-4">
                <div className="flex items-center justify-between bg-gradient-to-l from-primary/10 to-transparent p-3 sm:p-4 rounded-xl">
                  <span className="text-lg sm:text-xl font-bold">الإجمالي الكلي:</span>
                  <span className="text-xl sm:text-2xl font-bold text-primary">{getCartTotal()} ج.م</span>
                </div>

                <Button
                  onClick={handleCheckoutFromCart}
                  className="w-full gap-2 h-11 sm:h-12 text-base sm:text-lg"
                  style={{ backgroundColor: '#25D366' }}
                >
                  <Package className="w-5 h-5" />
                  إتمام عملية الشراء
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Checkout Modal */}
      <Dialog open={isCheckoutOpen} onOpenChange={setIsCheckoutOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl sm:text-2xl flex items-center gap-2">
              <Package className="w-6 h-6 sm:w-7 sm:h-7 text-primary" />
              إتمام عملية الشراء
            </DialogTitle>
            <p className="text-xs sm:text-sm text-muted-foreground">
              املأ بياناتك لإتمام الطلب عبر واتساب
            </p>
          </DialogHeader>

          <div className="space-y-5 sm:space-y-6">
            {/* Checkout Items */}
            <div className="glass-card p-4 sm:p-5 space-y-4 neon-border">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base sm:text-lg flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-primary" />
                  المنتجات المطلوبة
                </h3>
                {checkoutItems.length > 1 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={addCheckoutItemsToCart}
                    className="text-xs gap-1"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    أضف للسلة
                  </Button>
                )}
              </div>

              <div className="space-y-3 max-h-52 sm:max-h-60 overflow-y-auto">
                {checkoutItems.map((item) => (
                  <div key={item.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
                    <img src={item.image} alt={item.name} className="w-14 h-14 sm:w-16 sm:h-16 rounded-lg object-cover shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-xs sm:text-sm line-clamp-1">{item.name}</p>
                      <p className="text-primary font-bold text-sm sm:text-base">{item.price} ج.م</p>
                    </div>
                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-7 w-7 sm:h-8 sm:w-8"
                        onClick={() => updateCheckoutQuantity(item.id, item.quantity - 1)}
                      >
                        <Minus className="w-3 h-3" />
                      </Button>
                      <span className="font-bold text-sm sm:text-base w-7 sm:w-8 text-center">
                        {item.quantity}
                      </span>
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-7 w-7 sm:h-8 sm:w-8"
                        onClick={() => updateCheckoutQuantity(item.id, item.quantity + 1)}
                      >
                        <Plus className="w-3 h-3" />
                      </Button>
                    </div>
                    <span className="font-bold text-primary whitespace-nowrap text-sm sm:text-base">
                      {item.price * item.quantity} ج.م
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t pt-3 flex justify-between items-center">
                <span className="font-bold text-base sm:text-lg">المجموع:</span>
                <span className="text-xl sm:text-2xl font-bold text-primary">{getCheckoutTotal()} ج.م</span>
              </div>
            </div>

            {/* Customer Form */}
            <div className="space-y-4">
              <h3 className="font-bold text-base sm:text-lg">بيانات العميل</h3>

              <div>
                <label className="text-xs sm:text-sm font-medium mb-2 block">
                  الاسم الكامل (الأول والأخير) *
                </label>
                <Input
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="محمد أحمد"
                  dir="rtl"
                  className={cn(
                    "text-sm sm:text-base h-11 sm:h-12",
                    formData.fullName && formData.fullName.trim().split(' ').filter(p => p.length > 0).length < 2 && "border-red-500 focus-visible:ring-red-500"
                  )}
                />
                {formData.fullName && formData.fullName.trim().split(' ').filter(p => p.length > 0).length < 2 && (
                  <p className="text-xs text-red-500 mt-1">⚠️ الاسم يجب أن يحتوي على كلمتين على الأقل</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs sm:text-sm font-medium mb-2 block">المحافظة *</label>
                  <Select
                    value={formData.governorate}
                    onValueChange={(value) => setFormData({ ...formData, governorate: value })}
                  >
                    <SelectTrigger
                      dir="rtl"
                      className={cn(
                        "h-11 sm:h-12",
                        !formData.governorate && "border-red-500/50"
                      )}
                    >
                      <SelectValue placeholder="اختر المحافظة" />
                    </SelectTrigger>
                    <SelectContent>
                      {GOVERNORATES.map((gov) => (
                        <SelectItem key={gov} value={gov}>
                          {gov}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-xs sm:text-sm font-medium mb-2 block">المدينة *</label>
                  <Input
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="المدينة"
                    dir="rtl"
                    className={cn(
                      "h-11 sm:h-12",
                      formData.city && !formData.city.trim() && "border-red-500 focus-visible:ring-red-500"
                    )}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs sm:text-sm font-medium mb-2 block">
                  رقم التواصل الأساسي *
                </label>
                <Input
                  value={formData.phone1}
                  onChange={(e) => setFormData({ ...formData, phone1: e.target.value })}
                  placeholder="01XXXXXXXXX"
                  dir="ltr"
                  type="tel"
                  className={cn(
                    "h-11 sm:h-12",
                    formData.phone1 && formData.phone1.trim().length < 11 && "border-red-500 focus-visible:ring-red-500"
                  )}
                />
                {formData.phone1 && formData.phone1.trim().length < 11 && (
                  <p className="text-xs text-red-500 mt-1">⚠️ رقم التليفون يجب أن يكون 11 رقم على الأقل</p>
                )}
              </div>

              <div>
                <label className="text-xs sm:text-sm font-medium mb-2 block">
                  رقم تواصل ثانوي (مختلف) *
                </label>
                <Input
                  value={formData.phone2}
                  onChange={(e) => setFormData({ ...formData, phone2: e.target.value })}
                  placeholder="01YYYYYYYYY"
                  dir="ltr"
                  type="tel"
                  className={cn(
                    "h-11 sm:h-12",
                    (formData.phone2 && formData.phone1 === formData.phone2) || (formData.phone2 && formData.phone2.trim().length < 11) ? "border-red-500 focus-visible:ring-red-500" : ""
                  )}
                />
                {formData.phone2 && formData.phone1 === formData.phone2 && (
                  <p className="text-xs text-red-500 mt-1">⚠️ يجب أن يكون رقم مختلف عن الرقم الأساسي</p>
                )}
                {formData.phone2 && formData.phone2.trim().length < 11 && formData.phone1 !== formData.phone2 && (
                  <p className="text-xs text-red-500 mt-1">⚠️ رقم التليفون يجب أن يكون 11 رقم على الأقل</p>
                )}
              </div>
            </div>

            {/* Submit Button */}
            <Button
              onClick={handleSubmitOrder}
              disabled={!isFormValid()}
              className="w-full gap-2 text-base sm:text-lg h-12 sm:h-14 text-white font-bold"
              style={{ backgroundColor: '#25D366' }}
            >
              <svg className="w-5 h-5 sm:w-6 sm:h-6" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
              </svg>
              إرسال الطلب عبر واتساب
            </Button>

            <p className="text-xs text-center text-muted-foreground">
              ✓ سيتم فتح واتساب تلقائياً لإتمام وتأكيد طلبك
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default StorePage;
