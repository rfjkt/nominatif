import { FilterQuery, Model, SortOrder } from 'mongoose';

export interface PaginationParams {
  page?: number;
  limit?: number;
  search?: string;
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface PaginationResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export interface QueryOptions<T> {
  searchFields?: Array<keyof T>;
  filter?: FilterQuery<T>;
  populate?: string | string[] | { path: string; select?: string }[];
  select?: string;
  sort?: string;
  order?: 'asc' | 'desc';
}

/**
 * Build pagination query for MongoDB
 */
export async function paginate<T>(
  model: Model<T>,
  params: PaginationParams,
  options: QueryOptions<T> = {}
): Promise<PaginationResult<T>> {
  const {
    page = 1,
    limit = 20,
    search,
    sort = 'createdAt',
    order = 'desc',
  } = params;

  const { searchFields = [], filter = {}, populate, select } = options;

  // Validate pagination params
  const validPage = Math.max(1, page);
  const validLimit = Math.min(Math.max(1, limit), 100); // Max 100 items per page
  const skip = (validPage - 1) * validLimit;

  // Build search query
  let query: FilterQuery<T> = { ...filter };

  if (search && searchFields.length > 0) {
    const searchRegex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    
    const searchConditions = searchFields.map((field) => ({
      [field]: searchRegex,
    }));

    query = {
      ...query,
      $or: searchConditions,
    };
  }

  // Build sort - use options if provided, otherwise use params
  const finalSort = options.sort || sort;
  const finalOrder = options.order || order;
  const sortOption: { [key: string]: SortOrder } = {
    [finalSort]: finalOrder === 'desc' ? -1 : 1,
  };

  // Execute query
  let queryChain = model.find(query).sort(sortOption).skip(skip).limit(validLimit);

  if (select) {
    queryChain = queryChain.select(select);
  }

  if (populate) {
    if (Array.isArray(populate)) {
      if (typeof populate[0] === 'string') {
        populate.forEach((p) => {
          queryChain = queryChain.populate(p as string);
        });
      } else {
        populate.forEach((p: any) => {
          queryChain = queryChain.populate(p);
        });
      }
    } else {
      queryChain = queryChain.populate(populate);
    }
  }

  const [data, total] = await Promise.all([
    queryChain.lean().exec(),
    model.countDocuments(query),
  ]);

  const totalPages = Math.ceil(total / validLimit);

  return {
    data: data as T[],
    pagination: {
      page: validPage,
      limit: validLimit,
      total,
      totalPages,
      hasNextPage: validPage < totalPages,
      hasPrevPage: validPage > 1,
    },
  };
}

/**
 * Parse pagination params from URL search params
 */
export function parsePaginationParams(searchParams: URLSearchParams): PaginationParams {
  return {
    page: parseInt(searchParams.get('page') || '1', 10),
    limit: parseInt(searchParams.get('limit') || '20', 10),
    search: searchParams.get('search') || undefined,
    sort: searchParams.get('sort') || 'createdAt',
    order: (searchParams.get('order') as 'asc' | 'desc') || 'desc',
  };
}

/**
 * Parse date range filter
 */
export function parseDateRange(
  from?: string | null,
  to?: string | null
): { $gte?: Date; $lte?: Date } | undefined {
  const range: { $gte?: Date; $lte?: Date } = {};

  if (from) {
    range.$gte = new Date(from);
  }

  if (to) {
    range.$lte = new Date(to);
  }

  return Object.keys(range).length > 0 ? range : undefined;
}
