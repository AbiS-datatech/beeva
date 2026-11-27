def register_blueprints(app):
    from .admin import admin_bp
    from .auth import auth_bp
    from .cart import cart_bp
    from .catalog import catalog_bp
    from .orders import orders_bp
    from .reviews import reviews_bp
    from .wishlist import wishlist_bp

    for blueprint in (auth_bp, catalog_bp, cart_bp, wishlist_bp, orders_bp, reviews_bp, admin_bp):
        app.register_blueprint(blueprint)
