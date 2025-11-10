import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { ArrowLeft } from 'lucide-react';

interface CartItem {
  productId: string;
  quantity: number;
  product?: {
    name: string;
    price: number;
  };
}

export const Checkout: React.FC = () => {
  const { storeSlug } = useParams<{ storeSlug: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [cart, setCart] = useState<CartItem[]>(location.state?.cart || []);
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('');
  const [processing, setProcessing] = useState(false);
  const [storeId, setStoreId] = useState<string>('');

  useEffect(() => {
    fetchStoreId();
  }, [storeSlug]);

  const fetchStoreId = async () => {
    if (!storeSlug) return;
    try {
      const { data, error } = await supabase
        .from('stores')
        .select('id')
        .eq('slug', storeSlug)
        .eq('is_active', true)
        .single();

      if (error) throw error;
      setStoreId(data.id);
    } catch (err) {
      console.error('Error fetching store:', err);
    }
  };

  const calculateTotals = () => {
    const subtotal = cart.reduce((sum, item) => {
      const price = item.product?.price || 0;
      return sum + price * item.quantity;
    }, 0);

    const tax = subtotal * 0.1;
    const shipping = subtotal > 100 ? 0 : 10;
    const total = subtotal + tax + shipping;
    const platformFee = total * 0.015;
    const sellerAmount = total - platformFee;

    return { subtotal, tax, shipping, total, platformFee, sellerAmount };
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeId) return;

    setProcessing(true);
    try {
      const totals = calculateTotals();
      const orderNumber = `ORD-${Date.now()}`;

      const { data, error } = await supabase
        .from('orders')
        .insert([
          {
            store_id: storeId,
            order_number: orderNumber,
            customer_email: customerEmail,
            customer_name: customerName,
            subtotal: totals.subtotal,
            tax: totals.tax,
            shipping_cost: totals.shipping,
            total_amount: totals.total,
            platform_fee: totals.platformFee,
            seller_amount: totals.sellerAmount,
            shipping_address: {
              address,
              city,
              postal_code: postalCode,
              country,
            },
            items: cart.map((item) => ({
              product_id: item.productId,
              quantity: item.quantity,
              price: item.product?.price || 0,
            })),
            payment_status: 'paid',
            status: 'confirmed',
          },
        ])
        .select()
        .single();

      if (error) throw error;

      const { error: balanceError } = await supabase.rpc('add_seller_balance', {
        store_id: storeId,
        amount: totals.sellerAmount,
      });

      if (balanceError && balanceError.code !== 'PGRST201') {
        console.error('Error updating balance:', balanceError);
      }

      navigate(`/order-confirmation/${data.id}`, {
        state: { order: data, totals },
      });
    } catch (err) {
      console.error('Error processing order:', err);
      alert('Failed to process order');
    } finally {
      setProcessing(false);
    }
  };

  const totals = calculateTotals();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft size={24} />
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Checkout</h1>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid md:grid-cols-3 gap-8">
          <div className="md:col-span-2">
            <form onSubmit={handleCheckout} className="bg-white rounded-lg shadow p-8 space-y-6">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Customer Information</h2>
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="col-span-2 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    required
                  />
                  <input
                    type="email"
                    placeholder="Email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="col-span-2 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>

              <div>
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Shipping Address</h2>
                <div className="space-y-4">
                  <input
                    type="text"
                    placeholder="Street Address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    required
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <input
                      type="text"
                      placeholder="City"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      required
                    />
                    <input
                      type="text"
                      placeholder="Postal Code"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={processing || cart.length === 0}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-semibold transition disabled:opacity-50"
              >
                {processing ? 'Processing...' : 'Complete Purchase'}
              </button>
            </form>
          </div>

          <div>
            <div className="bg-white rounded-lg shadow p-8 sticky top-8">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Order Summary</h2>
              <div className="space-y-3 mb-6 pb-6 border-b border-gray-200">
                {cart.map((item) => (
                  <div key={item.productId} className="flex justify-between text-sm">
                    <span className="text-gray-600">
                      {item.product?.name} × {item.quantity}
                    </span>
                    <span className="font-medium">
                      ${((item.product?.price || 0) * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 text-sm mb-6 pb-6 border-b border-gray-200">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal</span>
                  <span>${totals.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Tax (10%)</span>
                  <span>${totals.tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Shipping</span>
                  <span>
                    {totals.shipping === 0 ? 'FREE' : `$${totals.shipping.toFixed(2)}`}
                  </span>
                </div>
              </div>

              <div className="flex justify-between text-lg font-bold text-gray-900">
                <span>Total</span>
                <span>${totals.total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
