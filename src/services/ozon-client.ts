/**
 * Ozon Seller API 客户端
 * 文档: https://docs.ozon.ru/api/seller/
 */

const OZON_API_BASE = "https://api-seller.ozon.ru";

interface OzonClientConfig {
  clientId: string;
  apiKey: string;
}

export class OzonClient {
  private clientId: string;
  private apiKey: string;

  constructor(config: OzonClientConfig) {
    this.clientId = config.clientId;
    this.apiKey = config.apiKey;
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const url = `${OZON_API_BASE}${path}`;
    const res = await fetch(url, {
      method,
      headers: {
        "Client-Id": this.clientId,
        "Api-Key": this.apiKey,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Ozon API Error [${res.status}]: ${errorText}`);
    }

    return res.json();
  }

  /** 测试连通性 */
  async testConnection(): Promise<boolean> {
    try {
      await this.request("POST", "/v1/product/info/list", {
        limit: 1,
      });
      return true;
    } catch {
      return false;
    }
  }

  /** 获取类目树 */
  async getCategoryTree() {
    return this.request("POST", "/v1/description-category/tree", {
      language: "DEFAULT",
    });
  }

  /** 获取类目属性 */
  async getCategoryAttributes(categoryId: number) {
    return this.request("POST", "/v1/description-category/attribute", {
      description_category_id: categoryId,
      language: "DEFAULT",
    });
  }

  /** 上传商品 */
  async importProduct(product: {
    offer_id: string;
    name: string;
    description?: string;
    category_id: number;
    price: string;
    old_price?: string;
    vat: string;
    barcode?: string;
    images: { file_name: string; primary: boolean }[];
    attributes: { id: number; values: { value: string }[] }[];
    depth?: number;
    width?: number;
    height?: number;
    weight?: number;
    dimension_unit?: string;
    weight_unit?: string;
  }) {
    return this.request("POST", "/v2/product/import", {
      items: [product],
    });
  }

  /** 获取商品列表 */
  async getProductList(params: {
    last_id?: string;
    limit?: number;
    offer_id?: string[];
    product_id?: number[];
    visibility?: string;
  }) {
    return this.request("POST", "/v2/product/info/list", params);
  }

  /** 获取订单列表 (FBS) */
  async getOrderList(params: {
    dir?: string;
    filter?: {
      since?: string;
      to?: string;
      status?: string;
    };
    limit?: number;
    offset?: number;
  }) {
    return this.request("POST", "/v3/posting/fbs/list", params);
  }

  /** 发货 */
  async shipOrder(postingNumbers: string[]) {
    return this.request("POST", "/v3/posting/fbs/ship", {
      posting_number: postingNumbers,
    });
  }
}
