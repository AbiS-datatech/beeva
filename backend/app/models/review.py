from app.extensions import db
from .user import iso


class Review(db.Model):
    __tablename__ = "reviews"

    id = db.Column(db.Integer, primary_key=True)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    rating = db.Column(db.Integer, nullable=False)
    title = db.Column(db.String(120))
    comment = db.Column(db.Text)
    created_at = db.Column(db.DateTime, server_default=db.text("CURRENT_TIMESTAMP"))
    updated_at = db.Column(db.DateTime, server_default=db.text("CURRENT_TIMESTAMP"), onupdate=db.func.current_timestamp())

    user = db.relationship("User")

    def to_dict(self, viewer_id=None):
        first_name = (self.user.name or "Customer").split()[0] if self.user else "Customer"
        return {"id": self.id, "productId": self.product_id, "rating": self.rating, "title": self.title, "comment": self.comment,
                "author": first_name, "verifiedPurchase": True, "createdAt": iso(self.created_at), "updatedAt": iso(self.updated_at),
                "isMine": viewer_id is not None and viewer_id == self.user_id}
