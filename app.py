from flask import Flask, render_template, request, jsonify, session
from flask_session import Session
import json
import os

app = Flask(__name__)
app.config['SECRET_KEY'] = 'your-secret-key-here'
app.config['SESSION_TYPE'] = 'filesystem'
Session(app)

# Sample product data
PRODUCTS = [
    {
        'id': 1,
        'name': 'Premium Wireless Headphones',
        'price': 99.99,
        'description': 'High-quality wireless headphones with noise cancellation',
        'image': 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300',
        'category': 'Electronics'
    },
    {
        'id': 2,
        'name': 'Smart Fitness Tracker',
        'price': 79.99,
        'description': 'Track your health and fitness goals with this smart device',
        'image': 'https://images.unsplash.com/photo-1576243345690-4e4b79b63288?w=300',
        'category': 'Electronics'
    },
    {
        'id': 3,
        'name': 'Classic Leather Backpack',
        'price': 49.99,
        'description': 'Durable leather backpack perfect for everyday use',
        'image': 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=300',
        'category': 'Fashion'
    },
    {
        'id': 4,
        'name': 'Organic Cotton T-Shirt',
        'price': 29.99,
        'description': 'Comfortable and sustainable organic cotton t-shirt',
        'image': 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=300',
        'category': 'Fashion'
    },
    {
        'id': 5,
        'name': 'Professional Camera Kit',
        'price': 299.99,
        'description': 'Complete camera kit with lenses and accessories',
        'image': 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=300',
        'category': 'Electronics'
    },
    {
        'id': 6,
        'name': 'Stainless Steel Water Bottle',
        'price': 24.99,
        'description': 'Eco-friendly insulated water bottle',
        'image': 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=300',
        'category': 'Home & Living'
    }
]

@app.route('/')
def index():
    return render_template('index.html', products=PRODUCTS)

@app.route('/product/<int:product_id>')
def product_detail(product_id):
    product = next((p for p in PRODUCTS if p['id'] == product_id), None)
    if product:
        return render_template('product_detail.html', product=product)
    return jsonify({'error': 'Product not found'}), 404

@app.route('/api/products')
def get_products():
    return jsonify(PRODUCTS)

@app.route('/api/products/<int:product_id>')
def get_product(product_id):
    product = next((p for p in PRODUCTS if p['id'] == product_id), None)
    if product:
        return jsonify(product)
    return jsonify({'error': 'Product not found'}), 404

@app.route('/api/cart', methods=['GET', 'POST', 'DELETE'])
def handle_cart():
    if 'cart' not in session:
        session['cart'] = []
    
    if request.method == 'GET':
        # Get full cart details with product info
        cart_items = []
        for item in session['cart']:
            product = next((p for p in PRODUCTS if p['id'] == item['product_id']), None)
            if product:
                cart_items.append({
                    **product,
                    'quantity': item['quantity']
                })
        return jsonify(cart_items)
    
    elif request.method == 'POST':
        data = request.json
        product_id = data.get('product_id')
        quantity = data.get('quantity', 1)
        
        if not product_id:
            return jsonify({'error': 'Product ID required'}), 400
        
        # Check if product exists
        if not any(p['id'] == product_id for p in PRODUCTS):
            return jsonify({'error': 'Product not found'}), 404
        
        # Update cart
        cart = session['cart']
        found = False
        for item in cart:
            if item['product_id'] == product_id:
                item['quantity'] += quantity
                found = True
                break
        
        if not found:
            cart.append({'product_id': product_id, 'quantity': quantity})
        
        session['cart'] = cart
        session.modified = True
        
        return jsonify({'message': 'Item added to cart', 'cart': cart})
    
    elif request.method == 'DELETE':
        data = request.json
        product_id = data.get('product_id')
        
        if product_id:
            cart = session['cart']
            cart = [item for item in cart if item['product_id'] != product_id]
            session['cart'] = cart
            session.modified = True
        
        return jsonify({'message': 'Cart updated', 'cart': session['cart']})

@app.route('/api/cart/update', methods=['POST'])
def update_cart_item():
    data = request.json
    product_id = data.get('product_id')
    quantity = data.get('quantity')
    
    if not product_id or quantity is None:
        return jsonify({'error': 'Product ID and quantity required'}), 400
    
    cart = session['cart']
    for item in cart:
        if item['product_id'] == product_id:
            if quantity <= 0:
                cart.remove(item)
            else:
                item['quantity'] = quantity
            break
    
    session['cart'] = cart
    session.modified = True
    
    return jsonify({'message': 'Cart updated', 'cart': cart})

@app.route('/cart')
def cart():
    return render_template('cart.html')

@app.route('/checkout')
def checkout():
    return render_template('checkout.html')

@app.route('/api/checkout', methods=['POST'])
def process_checkout():
    data = request.json
    # In a real application, you would process payment here
    # For demo purposes, we'll just clear the cart
    
    # Validate required fields
    required_fields = ['name', 'email', 'address', 'city', 'zip']
    for field in required_fields:
        if not data.get(field):
            return jsonify({'error': f'Missing required field: {field}'}), 400
    
    # Clear the cart after successful checkout
    session['cart'] = []
    session.modified = True
    
    return jsonify({
        'message': 'Order placed successfully!',
        'order_id': 'ORD-' + str(hash(str(data)))[:8]
    })

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
