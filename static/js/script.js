// Cart Management
class CartManager {
    constructor() {
        this.cartCount = document.getElementById('cartCount');
        this.toast = document.getElementById('toast');
        this.toastMessage = document.getElementById('toastMessage');
        this.toastTimeout = null;
        this.init();
    }

    async init() {
        await this.updateCartCount();
        this.loadCartItems();
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Listen for form submissions on checkout page
        const checkoutForm = document.getElementById('checkoutForm');
        if (checkoutForm) {
            checkoutForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.placeOrder();
            });
        }
    }

    async updateCartCount() {
        try {
            const response = await fetch('/api/cart');
            if (response.ok) {
                const cartItems = await response.json();
                const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
                if (this.cartCount) {
                    this.cartCount.textContent = totalItems;
                }
                return cartItems;
            }
        } catch (error) {
            console.error('Error updating cart count:', error);
        }
        return [];
    }

    async loadCartItems() {
        const cartItemsContainer = document.getElementById('cartItems');
        const emptyCart = document.getElementById('emptyCart');
        const cartSidebar = document.getElementById('cartSidebar');

        if (!cartItemsContainer) return;

        try {
            const response = await fetch('/api/cart');
            if (!response.ok) throw new Error('Failed to fetch cart');
            
            const cartItems = await response.json();
            
            if (cartItems.length === 0) {
                if (emptyCart) emptyCart.style.display = 'block';
                if (cartSidebar) cartSidebar.style.display = 'none';
                if (cartItemsContainer) {
                    cartItemsContainer.innerHTML = `
                        <div class="empty-cart" id="emptyCart">
                            <i class="fas fa-shopping-cart"></i>
                            <h3>Your cart is empty</h3>
                            <p>Start shopping and add items to your cart</p>
                            <a href="/#products" class="btn btn-primary">Browse Products</a>
                        </div>
                    `;
                }
                return;
            }

            if (emptyCart) emptyCart.style.display = 'none';
            if (cartSidebar) cartSidebar.style.display = 'block';

            // Render cart items
            let html = '';
            let subtotal = 0;

            cartItems.forEach(item => {
                const itemTotal = item.price * item.quantity;
                subtotal += itemTotal;
                
                html += `
                    <div class="cart-item" data-id="${item.id}">
                        <div class="cart-item-image">
                            <img src="${item.image}" alt="${item.name}">
                        </div>
                        <div class="cart-item-info">
                            <h4>${item.name}</h4>
                            <div class="item-price">$${item.price.toFixed(2)}</div>
                            <div class="item-total">Total: $${itemTotal.toFixed(2)}</div>
                        </div>
                        <div class="cart-item-actions">
                            <div class="quantity-control">
                                <button class="quantity-btn" onclick="cartManager.updateQuantity(${item.id}, ${item.quantity - 1})">-</button>
                                <span class="quantity-display">${item.quantity}</span>
                                <button class="quantity-btn" onclick="cartManager.updateQuantity(${item.id}, ${item.quantity + 1})">+</button>
                            </div>
                            <button class="remove-item" onclick="cartManager.removeItem(${item.id})">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                `;
            });

            cartItemsContainer.innerHTML = html;

            // Update summary
            this.updateSummary(subtotal);

        } catch (error) {
            console.error('Error loading cart:', error);
        }
    }

    updateSummary(subtotal) {
        const shipping = subtotal > 50 ? 0 : 10;
        const tax = subtotal * 0.1;
        const total = subtotal + shipping + tax;

        const elements = {
            subtotal: document.getElementById('subtotal'),
            shipping: document.getElementById('shipping'),
            tax: document.getElementById('tax'),
            total: document.getElementById('total'),
            checkoutSubtotal: document.getElementById('checkoutSubtotal'),
            checkoutShipping: document.getElementById('checkoutShipping'),
            checkoutTax: document.getElementById('checkoutTax'),
            checkoutTotal: document.getElementById('checkoutTotal')
        };

        if (elements.subtotal) elements.subtotal.textContent = `$${subtotal.toFixed(2)}`;
        if (elements.shipping) elements.shipping.textContent = `$${shipping.toFixed(2)}`;
        if (elements.tax) elements.tax.textContent = `$${tax.toFixed(2)}`;
        if (elements.total) elements.total.textContent = `$${total.toFixed(2)}`;
        if (elements.checkoutSubtotal) elements.checkoutSubtotal.textContent = `$${subtotal.toFixed(2)}`;
        if (elements.checkoutShipping) elements.checkoutShipping.textContent = `$${shipping.toFixed(2)}`;
        if (elements.checkoutTax) elements.checkoutTax.textContent = `$${tax.toFixed(2)}`;
        if (elements.checkoutTotal) elements.checkoutTotal.textContent = `$${total.toFixed(2)}`;

        // Update checkout items
        this.updateCheckoutItems();
    }

    async updateQuantity(productId, newQuantity) {
        if (newQuantity < 0) return;

        try {
            const response = await fetch('/api/cart/update', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    product_id: productId,
                    quantity: newQuantity
                })
            });

            if (response.ok) {
                await this.loadCartItems();
                await this.updateCartCount();
                this.showToast('Cart updated successfully!');
            }
        } catch (error) {
            console.error('Error updating quantity:', error);
            this.showToast('Error updating cart', 'error');
        }
    }

    async removeItem(productId) {
        try {
            const response = await fetch('/api/cart', {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    product_id: productId
                })
            });

            if (response.ok) {
                await this.loadCartItems();
                await this.updateCartCount();
                this.showToast('Item removed from cart');
            }
        } catch (error) {
            console.error('Error removing item:', error);
            this.showToast('Error removing item', 'error');
        }
    }

    showToast(message, type = 'success') {
        if (!this.toast || !this.toastMessage) return;

        this.toastMessage.textContent = message;
        this.toast.className = 'toast show';
        
        if (type === 'error') {
            this.toast.style.borderLeftColor = '#ff4757';
            this.toast.querySelector('i').style.color = '#ff4757';
        } else {
            this.toast.style.borderLeftColor = '#6c63ff';
            this.toast.querySelector('i').style.color = '#6c63ff';
        }

        clearTimeout(this.toastTimeout);
        this.toastTimeout = setTimeout(() => {
            this.toast.classList.remove('show');
        }, 3000);
    }

    async placeOrder() {
        const form = document.getElementById('checkoutForm');
        if (!form) return;

        const formData = new FormData(form);
        const data = {
            name: formData.get('name'),
            email: formData.get('email'),
            phone: formData.get('phone'),
            address: formData.get('address'),
            city: formData.get('city'),
            zip: formData.get('zip'),
            notes: formData.get('notes')
        };

        // Validate required fields
        if (!data.name || !data.email || !data.address || !data.city || !data.zip) {
            this.showToast('Please fill in all required fields', 'error');
            return;
        }

        try {
            const response = await fetch('/api/checkout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok) {
                this.showToast('Order placed successfully! 🎉');
                setTimeout(() => {
                    window.location.href = '/';
                }, 2000);
            } else {
                this.showToast(result.error || 'Error placing order', 'error');
            }
        } catch (error) {
            console.error('Error placing order:', error);
            this.showToast('Error placing order', 'error');
        }
    }

    async updateCheckoutItems() {
        const checkoutItemsContainer = document.getElementById('checkoutItems');
        if (!checkoutItemsContainer) return;

        try {
            const response = await fetch('/api/cart');
            if (!response.ok) throw new Error('Failed to fetch cart');
            
            const cartItems = await response.json();
            
            if (cartItems.length === 0) {
                checkoutItemsContainer.innerHTML = '<p>Your cart is empty</p>';
                return;
            }

            let html = '';
            cartItems.forEach(item => {
                html += `
                    <div class="checkout-item">
                        <span>${item.name} × ${item.quantity}</span>
                        <span>$${(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                `;
            });

            checkoutItemsContainer.innerHTML = html;
        } catch (error) {
            console.error('Error updating checkout items:', error);
        }
    }
}

// Product Functions
async function addToCart(productId) {
    try {
        const response = await fetch('/api/cart', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                product_id: productId,
                quantity: 1
            })
        });

        if (response.ok) {
            await cartManager.updateCartCount();
            cartManager.showToast('Item added to cart! 🛒');
            
            // Animate the cart button
            const cartBtn = document.querySelector('.cart-btn');
            if (cartBtn) {
                cartBtn.style.transform = 'scale(1.2)';
                setTimeout(() => {
                    cartBtn.style.transform = 'scale(1)';
                }, 200);
            }
        }
    } catch (error) {
        console.error('Error adding to cart:', error);
        cartManager.showToast('Error adding to cart', 'error');
    }
}

function viewProduct(productId) {
    window.location.href = `/product/${productId}`;
}

function proceedToCheckout() {
    window.location.href = '/checkout';
}

// Initialize Cart Manager
const cartManager = new CartManager();

// Expose functions globally
window.addToCart = addToCart;
window.viewProduct = viewProduct;
window.proceedToCheckout = proceedToCheckout;
window.cartManager = cartManager;
