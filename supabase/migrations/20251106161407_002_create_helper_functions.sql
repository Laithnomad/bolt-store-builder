/*
  # Create helper functions for seller balance management
  
  1. Functions
    - `add_seller_balance()` - Add funds to seller's available balance when order is completed
    - `calculate_commission()` - Calculate platform fee (1.5%) and seller amount (98.5%)
*/

CREATE OR REPLACE FUNCTION add_seller_balance(store_id uuid, amount numeric)
RETURNS void AS $$
BEGIN
  UPDATE seller_balance
  SET 
    available_balance = available_balance + amount,
    updated_at = now()
  WHERE seller_balance.store_id = add_seller_balance.store_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION calculate_commission(total_amount numeric)
RETURNS TABLE(platform_fee numeric, seller_amount numeric) AS $$
BEGIN
  RETURN QUERY SELECT 
    (total_amount * 0.015)::numeric,
    (total_amount * 0.985)::numeric;
END;
$$ LANGUAGE plpgsql;
