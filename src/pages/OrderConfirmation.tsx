import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { CheckCircle, Download } from 'lucide-react';

interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  total_amount: number;
  created_at: string;
  items: any[];
}

export const OrderConfirmation: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [order, setOrder] = useState<Order | null>(location.state?.order || null);
  const [totals, setTotals] = useState(location.state?.totals || null);
  const [loading, setLoading] = useState(!order);

  useEffect(() => {
    if (!order && orderId) {
      fetchOrder();
    }
  }, [orderId]);

  const fetchOrder = async () => {
    if (!orderId) return;
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .single();

      if (error) throw error;
      setOrder(data);
    } catch (err) {
      console.error('Error fetching order:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-2xl mx-auto px-4 py-12 text-center">
          <p className="text-gray-600 text-lg">Order not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-white rounded-lg shadow-lg p-12 text-center">
          <div className="flex justify-center mb-6">
            <div className="animate-bounce">
              <CheckCircle size={64} className="text-green-500" />
            </div>
          </div>

          <h1 className="text-4xl font-bold text-gray-900 mb-2">Thank You!</h1>
          <p className="text-gray-600 text-lg mb-8">Your order has been confirmed</p>

          <div className="bg-gray-50 rounded-lg p-8 mb-8">
            <div className="mb-6">
              <p className="text-gray-600 text-sm mb-1">Order Number</p>
              <p className="text-2xl font-bold text-gray-900">{order.order_number}</p>
            </div>

            <div className="grid grid-cols-3 gap-6 mb-8 pb-8 border-b border-gray-200">
              <div>
                <p className="text-gray-600 text-sm mb-1">Total Amount</p>
                <p className="text-2xl font-bold text-gray-900">
                  ${order.total_amount.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-gray-600 text-sm mb-1">Items</p>
                <p className="text-2xl font-bold text-gray-900">
                  {order.items?.length || 0}
                </p>
              </div>
              <div>
                <p className="text-gray-600 text-sm mb-1">Date</p>
                <p className="text-lg font-semibold text-gray-900">
                  {new Date(order.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>

            {totals && (
              <div className="space-y-2 text-left mb-8">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span>${totals.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Tax (10%)</span>
                  <span>${totals.tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Shipping</span>
                  <span>{totals.shipping === 0 ? 'FREE' : `$${totals.shipping.toFixed(2)}`}</span>
                </div>
              </div>
            )}
          </div>

          <div className="bg-blue-50 rounded-lg p-6 mb-8">
            <p className="text-gray-700">
              A confirmation email has been sent to you. You can track your order status anytime.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <button
              onClick={() => navigate('/shop/default')}
              className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-900 py-3 rounded-lg font-semibold transition"
            >
              Continue Shopping
            </button>
            <button
              onClick={() => window.print()}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-semibold transition flex items-center justify-center gap-2"
            >
              <Download size={20} />
              Print Receipt
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
