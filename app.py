import os
from flask import Flask, render_template, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'sqlite:///foodmap.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.secret_key = os.getenv('FLASK_SECRET_KEY', 'dev-key-change-me')

db = SQLAlchemy(app)

# ---------- Database Models ----------
class FoodPoint(db.Model):
    __tablename__ = 'food_points'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(200), nullable=False)
    lat = db.Column(db.Float, nullable=False)
    lng = db.Column(db.Float, nullable=False)
    category = db.Column(db.String(50), nullable=False)  # grocery, food_bank, meal_site
    description = db.Column(db.Text, default='')
    dietary_restrictions = db.Column(db.String(100), default='none')
    hours = db.Column(db.String(200), default='')
    source = db.Column(db.String(50), default='admin')  # admin or user
    created_at = db.Column(db.DateTime, server_default=db.func.now())

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'lat': self.lat,
            'lng': self.lng,
            'category': self.category,
            'description': self.description,
            'dietary_restrictions': self.dietary_restrictions,
            'hours': self.hours,
            'source': self.source,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

# ---------- Seed Data ----------
def seed_points():
    if FoodPoint.query.first():
        return  # already seeded
    initial = [
        {'name': 'HEB Grocery - Riverside', 'lat': 30.2535, 'lng': -97.7249, 'category': 'grocery',
         'description': 'Accepts SNAP/EBT. Large selection.', 'dietary_restrictions': 'none', 'hours': '6am-11pm'},
        {'name': 'Central Texas Food Bank', 'lat': 30.2557, 'lng': -97.7515, 'category': 'food_bank',
         'description': 'Distribution Tue & Thu 9am-12pm. Bring ID.', 'dietary_restrictions': 'none', 'hours': 'Tue/Thu 9am-12pm'},
        {'name': 'UT Campus Community Meal', 'lat': 30.2815, 'lng': -97.7385, 'category': 'meal_site',
         'description': 'Free community dinner every Wed 5:30-7pm. All welcome.', 'dietary_restrictions': 'vegetarian available',
         'hours': 'Wed 5:30-7pm'},
        {'name': 'Wheatsville Co-op', 'lat': 30.3103, 'lng': -97.7239, 'category': 'grocery',
         'description': 'Cooperative grocer. SNAP accepted. Bulk bins.', 'dietary_restrictions': 'vegan/gluten-free options',
         'hours': '8am-10pm'},
        {'name': 'St. Mary Cathedral Food Pantry', 'lat': 30.2681, 'lng': -97.7313, 'category': 'food_bank',
         'description': 'Wed & Fri 9-11am. Call ahead.', 'dietary_restrictions': 'none', 'hours': 'Wed/Fri 9-11am'},
    ]
    for p in initial:
        fp = FoodPoint(**p)
        db.session.add(fp)
    db.session.commit()

with app.app_context():
    db.create_all()
    seed_points()

# ---------- Routes ----------
@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/points')
def get_points():
    category = request.args.get('category')
    query = FoodPoint.query
    if category and category != 'all':
        query = query.filter_by(category=category)
    points = query.all()
    return jsonify([p.to_dict() for p in points])

@app.route('/api/points', methods=['POST'])
def add_point():
    data = request.get_json()
    if not data or not data.get('name') or not data.get('lat') or not data.get('lng') or not data.get('category'):
        return jsonify({'error': 'Missing required fields: name, lat, lng, category'}), 400
    allowed_categories = ['grocery', 'food_bank', 'meal_site']
    if data['category'] not in allowed_categories:
        return jsonify({'error': 'Category must be one of: grocery, food_bank, meal_site'}), 400
    fp = FoodPoint(
        name=data['name'],
        lat=float(data['lat']),
        lng=float(data['lng']),
        category=data['category'],
        description=data.get('description', ''),
        dietary_restrictions=data.get('dietary_restrictions', 'none'),
        hours=data.get('hours', ''),
        source='user'
    )
    db.session.add(fp)
    db.session.commit()
    return jsonify(fp.to_dict()), 201

if __name__ == '__main__':
    app.run(debug=True, port=5000)
# nudge
# tweak
# trying
