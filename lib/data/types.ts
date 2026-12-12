// Domain types shared by the browser store, the HTTP client and the Prisma server.

export type Role = "customer" | "seller" | "admin";
export type StoreStatus = "pending" | "approved" | "rejected";
export type OrderStatus = "ORDER_PLACED" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED";
export type PaymentMethod = "COD";

export const ORDER_STATUSES: OrderStatus[] = ["ORDER_PLACED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];

export const CATEGORIES = [
    "Audio",
    "Wearables",
    "Smart Home",
    "Accessories",
    "Gaming",
    "Decor",
] as const;
export type Category = (typeof CATEGORIES)[number];

export interface UserRecord {
    id: string;
    name: string;
    email: string;
    role: Role;
    passwordHash: string;
    passwordSalt: string;
    createdAt: string;
}

export type PublicUser = Pick<UserRecord, "id" | "name" | "email" | "role" | "createdAt">;

export interface StoreRecord {
    id: string;
    userId: string;
    name: string;
    username: string;
    description: string;
    email: string;
    contact: string;
    address: string;
    logo: string;
    status: StoreStatus;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface ProductRecord {
    id: string;
    storeId: string;
    name: string;
    description: string;
    mrp: number;
    price: number;
    images: string[];
    category: string;
    inStock: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface AddressRecord {
    id: string;
    userId: string;
    name: string;
    email: string;
    street: string;
    city: string;
    state: string;
    zip: string;
    country: string;
    phone: string;
    createdAt: string;
}

export interface CouponRecord {
    /** The upper-case coupon code doubles as the primary key. */
    id: string;
    code: string;
    description: string;
    /** Percentage, 1-90. */
    discount: number;
    forNewUser: boolean;
    expiresAt: string;
    createdAt: string;
}

export interface OrderLine {
    productId: string;
    name: string;
    image: string;
    price: number;
    quantity: number;
}

export interface OrderRecord {
    id: string;
    /** Orders placed in the same checkout share a group id. */
    checkoutId: string;
    userId: string;
    storeId: string;
    items: OrderLine[];
    address: Omit<AddressRecord, "userId" | "createdAt">;
    subtotal: number;
    discount: number;
    total: number;
    coupon: { code: string; discount: number } | null;
    paymentMethod: PaymentMethod;
    isPaid: boolean;
    status: OrderStatus;
    createdAt: string;
    updatedAt: string;
}

export interface RatingRecord {
    id: string;
    userId: string;
    productId: string;
    orderId: string;
    rating: number;
    review: string;
    createdAt: string;
}

export interface SubscriberRecord {
    id: string;
    email: string;
    createdAt: string;
}

// ---------- View models returned by the API ----------

export interface StoreSummary {
    id: string;
    name: string;
    username: string;
    logo: string;
}

export interface ProductView extends ProductRecord {
    store: StoreSummary;
    ratingAverage: number;
    ratingCount: number;
}

export interface ReviewView {
    id: string;
    rating: number;
    review: string;
    userName: string;
    createdAt: string;
    productId: string;
    productName: string;
}

export interface ProductDetail extends ProductView {
    reviews: ReviewView[];
}

export interface PublicStore extends StoreSummary {
    description: string;
    email: string;
    address: string;
    createdAt: string;
}

export interface StoreWithOwner extends StoreRecord {
    owner: { name: string; email: string } | null;
}

export interface OrderView extends OrderRecord {
    storeName: string;
    customer: { name: string; email: string } | null;
    /** productIds in this order the current user has already rated */
    ratedProductIds: string[];
}

export interface CartLine {
    productId: string;
    quantity: number;
}

export interface QuoteLine extends OrderLine {
    storeId: string;
    lineTotal: number;
}

export interface Quote {
    lines: QuoteLine[];
    subtotal: number;
    discount: number;
    shipping: number;
    total: number;
    coupon: { code: string; discount: number; description: string } | null;
    /** Product ids that were dropped (missing, out of stock or store inactive). */
    unavailable: string[];
}

export interface AdminDashboard {
    products: number;
    revenue: number;
    orders: number;
    stores: number;
    pendingStores: number;
    customers: number;
    subscribers: number;
    ordersByDay: { date: string; orders: number; revenue: number }[];
}

export interface SellerDashboard {
    totalProducts: number;
    totalEarnings: number;
    totalOrders: number;
    openOrders: number;
    reviews: ReviewView[];
}

// ---------- Inputs ----------

export interface SignUpInput {
    name: string;
    email: string;
    password: string;
    role?: "customer" | "seller";
}

export interface SignInInput {
    email: string;
    password: string;
}

export interface StoreInput {
    name: string;
    username: string;
    description: string;
    email: string;
    contact: string;
    address: string;
    logo?: string;
}

export interface ProductInput {
    name: string;
    description: string;
    mrp: number;
    price: number;
    category: string;
    images: string[];
    inStock?: boolean;
}

export type AddressInput = Omit<AddressRecord, "id" | "userId" | "createdAt">;

export interface CouponInput {
    code: string;
    description: string;
    discount: number;
    forNewUser: boolean;
    expiresAt: string;
}

export interface PlaceOrderInput {
    items: CartLine[];
    addressId: string;
    couponCode?: string;
    paymentMethod?: PaymentMethod;
}

export interface RatingInput {
    orderId: string;
    productId: string;
    rating: number;
    review: string;
}

export interface ProductQuery {
    search?: string;
    category?: string;
    storeUsername?: string;
}

/**
 * The repository interface the UI talks to. Implemented by the browser store
 * (GitHub Pages) via `Marketplace` + `LocalDatabase`, by `HttpMarketApi` (which
 * proxies to Next route handlers), and on the server by `Marketplace` +
 * `PrismaDatabase`.
 */
export interface MarketApi {
    // auth
    me(): Promise<PublicUser | null>;
    signUp(input: SignUpInput): Promise<PublicUser>;
    signIn(input: SignInInput): Promise<PublicUser>;
    signOut(): Promise<void>;

    // catalogue
    listProducts(query?: ProductQuery): Promise<ProductView[]>;
    getProduct(id: string): Promise<ProductDetail | null>;
    getStore(username: string): Promise<PublicStore | null>;

    // customer
    listAddresses(): Promise<AddressRecord[]>;
    addAddress(input: AddressInput): Promise<AddressRecord>;
    quote(items: CartLine[], couponCode?: string): Promise<Quote>;
    placeOrder(input: PlaceOrderInput): Promise<OrderView[]>;
    myOrders(): Promise<OrderView[]>;
    rateProduct(input: RatingInput): Promise<RatingRecord>;
    subscribe(email: string): Promise<{ alreadySubscribed: boolean }>;

    // seller
    myStore(): Promise<StoreRecord | null>;
    createStore(input: StoreInput): Promise<StoreRecord>;
    listMyProducts(): Promise<ProductRecord[]>;
    createProduct(input: ProductInput): Promise<ProductRecord>;
    updateProduct(id: string, input: ProductInput): Promise<ProductRecord>;
    toggleStock(id: string): Promise<ProductRecord>;
    deleteProduct(id: string): Promise<void>;
    listStoreOrders(): Promise<OrderView[]>;
    updateOrderStatus(id: string, status: OrderStatus): Promise<OrderView>;
    sellerDashboard(): Promise<SellerDashboard>;

    // admin
    adminDashboard(): Promise<AdminDashboard>;
    listStores(status?: StoreStatus): Promise<StoreWithOwner[]>;
    setStoreStatus(id: string, status: "approved" | "rejected"): Promise<StoreRecord>;
    toggleStoreActive(id: string): Promise<StoreRecord>;
    listCoupons(): Promise<CouponRecord[]>;
    createCoupon(input: CouponInput): Promise<CouponRecord>;
    deleteCoupon(code: string): Promise<void>;
}

/** Method names that may be invoked over HTTP. */
export const API_METHODS: (keyof MarketApi)[] = [
    "me", "signUp", "signIn", "signOut",
    "listProducts", "getProduct", "getStore",
    "listAddresses", "addAddress", "quote", "placeOrder", "myOrders", "rateProduct", "subscribe",
    "myStore", "createStore", "listMyProducts", "createProduct", "updateProduct", "toggleStock", "deleteProduct",
    "listStoreOrders", "updateOrderStatus", "sellerDashboard",
    "adminDashboard", "listStores", "setStoreStatus", "toggleStoreActive", "listCoupons", "createCoupon", "deleteCoupon",
];

export class ApiError extends Error {
    status: number;
    constructor(message: string, status = 400) {
        super(message);
        this.name = "ApiError";
        this.status = status;
    }
}
