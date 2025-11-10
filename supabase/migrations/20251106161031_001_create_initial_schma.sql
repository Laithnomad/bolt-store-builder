/*
  # Multi-tenant Store Platform Schema

  1. New Tables
    - `users` (extends auth.users)
      - `id` (uuid, primary key, references auth.users.id)
      - `email` (text, unique)
      - `full_name` (text)
      - `avatar_url` (text)
      - `created_at` (timestamp)
    
    - `stores`
      - `id` (uuid, primary key)
      - `owner_id` (uuid, references users.id)
      - `name` (text, unique)
      - `slug` (text, unique)
      - `description` (text)
      - `logo_url` (text)
      - `banner_url` (text)
      - `subdomain` (text, unique)
      - `custom_domain` (text, unique, nullable)
      - `domain_verified` (boolean, default false)
      - `theme_color` (text)
      - `is_active` (boolean, default true)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `products`
      - `id` (uuid, primary key)
      - `store_id` (uuid, references stores.id)
      - `name` (text)
      - `description` (text)
      - `price` (numeric)
      - `cost` (numeric, for cost calculation)
      - `stock_quantity` (integer, default 0)
      - `sku` (text)
      - `category` (text)
      - `images` (text[], array of image URLs)
      - `is_physical` (boolean, default true)
      - `weight` (numeric, nullable)
      - `dimensions` (jsonb, nullable)
      - `is_active` (boolean, default true)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `orders`
      - `id` (uuid, primary key)
      - `store_id` (uuid, references stores.id)
      - `order_number` (text, unique)
      - `customer_email` (text)
      - `customer_name` (text)
      - `subtotal` (numeric)
      - `tax` (numeric, default 0)
      - `shipping_cost` (numeric, default 0)
      - `total_amount` (numeric)
      - `platform_fee` (numeric, calculated as 1.5%)
      - `seller_amount` (numeric, calculated as 98.5%)
      - `status` (text, default 'pending')
      - `payment_status` (text, default 'unpaid')
      - `stripe_payment_intent_id` (text, nullable)
      - `shipping_address` (jsonb)
      - `items` (jsonb, array of order items)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `seller_balance`
      - `id` (uuid, primary key)
      - `store_id` (uuid, references stores.id, unique)
      - `available_balance` (numeric, default 0)
      - `pending_balance` (numeric, default 0)
      - `total_withdrawn` (numeric, default 0)
      - `updated_at` (timestamp)
    
    - `withdrawals`
      - `id` (uuid, primary key)
      - `store_id` (uuid, references stores.id)
      - `amount` (numeric)
      - `status` (text, default 'pending')
      - `stripe_payout_id` (text, nullable)
      - `requested_at` (timestamp)
      - `processed_at` (timestamp, nullable)

  2. Security
    - Enable RLS on all tables
    - Users can only access their own data
    - Sellers can only manage their own stores and products
    - Public access to published storefronts
*/

-- Create users profile table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text,
  avatar_url text,
  created_at timestamptz DEFAULT now()
);

-- Create stores table
CREATE TABLE IF NOT EXISTS stores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  description text,
  logo_url text,
  banner_url text,
  subdomain text UNIQUE NOT NULL,
  custom_domain text UNIQUE,
  domain_verified boolean DEFAULT false,
  theme_color text DEFAULT '#000000',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create products table
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  price numeric NOT NULL CHECK (price > 0),
  cost numeric DEFAULT 0,
  stock_quantity integer DEFAULT 0,
  sku text,
  category text,
  images text[] DEFAULT '{}',
  is_physical boolean DEFAULT true,
  weight numeric,
  dimensions jsonb,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create orders table
CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  order_number text NOT NULL UNIQUE,
  customer_email text NOT NULL,
  customer_name text NOT NULL,
  subtotal numeric NOT NULL,
  tax numeric DEFAULT 0,
  shipping_cost numeric DEFAULT 0,
  total_amount numeric NOT NULL,
  platform_fee numeric,
  seller_amount numeric,
  status text DEFAULT 'pending',
  payment_status text DEFAULT 'unpaid',
  stripe_payment_intent_id text,
  shipping_address jsonb,
  items jsonb NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create seller balance table
CREATE TABLE IF NOT EXISTS seller_balance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL UNIQUE REFERENCES stores(id) ON DELETE CASCADE,
  available_balance numeric DEFAULT 0,
  pending_balance numeric DEFAULT 0,
  total_withdrawn numeric DEFAULT 0,
  updated_at timestamptz DEFAULT now()
);

-- Create withdrawals table
CREATE TABLE IF NOT EXISTS withdrawals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  amount numeric NOT NULL CHECK (amount > 0),
  status text DEFAULT 'pending',
  stripe_payout_id text,
  requested_at timestamptz DEFAULT now(),
  processed_at timestamptz
);

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE seller_balance ENABLE ROW LEVEL SECURITY;
ALTER TABLE withdrawals ENABLE ROW LEVEL SECURITY;

-- Users policies
CREATE POLICY "Users can view own profile"
  ON users FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Stores policies
CREATE POLICY "Store owners can view own stores"
  ON stores FOR SELECT
  TO authenticated
  USING (auth.uid() = owner_id);

CREATE POLICY "Store owners can create stores"
  ON stores FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Store owners can update own stores"
  ON stores FOR UPDATE
  TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Public can view active stores by subdomain"
  ON stores FOR SELECT
  TO anon
  USING (is_active = true);

-- Products policies
CREATE POLICY "Store owners can manage own products"
  ON products FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores
      WHERE stores.id = products.store_id
      AND stores.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM stores
      WHERE stores.id = products.store_id
      AND stores.owner_id = auth.uid()
    )
  );

CREATE POLICY "Public can view active products"
  ON products FOR SELECT
  TO anon
  USING (
    is_active = true
    AND EXISTS (
      SELECT 1 FROM stores
      WHERE stores.id = products.store_id
      AND stores.is_active = true
    )
  );

-- Orders policies
CREATE POLICY "Store owners can view own orders"
  ON orders FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores
      WHERE stores.id = orders.store_id
      AND stores.owner_id = auth.uid()
    )
  );

CREATE POLICY "Anyone can create orders"
  ON orders FOR INSERT
  TO anon
  WITH CHECK (true);

-- Seller balance policies
CREATE POLICY "Store owners can view own balance"
  ON seller_balance FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores
      WHERE stores.id = seller_balance.store_id
      AND stores.owner_id = auth.uid()
    )
  );

-- Withdrawals policies
CREATE POLICY "Store owners can view own withdrawals"
  ON withdrawals FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores
      WHERE stores.id = withdrawals.store_id
      AND stores.owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can request withdrawals"
  ON withdrawals FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM stores
      WHERE stores.id = withdrawals.store_id
      AND stores.owner_id = auth.uid()
    )
  );
