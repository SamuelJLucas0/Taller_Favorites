import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { PutCommand, GetCommand } from "@aws-sdk/lib-dynamodb";
import { dynamo } from "../lib/dynamodb";
import { ok, badRequest, unauthorized, internalError } from "../lib/response";
import { withCors } from "../common/cors";

const FAVORITES_TABLE = process.env.FAVORITES_TABLE!;

interface AddFavoriteBody {
    productId: string;
    name: string;        
    price: number;       
}

interface Favorite {
    userId: string;
    productId: string;
    name: string;        
    price: number;       
    addedAt: string;
}

async function addFavoriteHandler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    try {
        // 1. Obtener userId del authorizer
        const userId = event.requestContext.authorizer?.userId;
        
        if (!userId) {
            return unauthorized("Unauthorized");
        }

        // 2. Validar que el body existe
        if (!event.body) {
            return badRequest("Body es requerido");
        }

        const body: AddFavoriteBody = JSON.parse(event.body);
        const { productId, name, price } = body;

        if (!productId || !name || typeof price !== "number") {
            return badRequest("Missing required fields: productId, name, price");
        }

        if (price <= 0) {
            return badRequest("Product price must be greater than 0");
        }

        // 4. Verificar si el producto ya está en favoritos
        const existingFavorite = await dynamo.send(
            new GetCommand({
                TableName: FAVORITES_TABLE,
                Key: {
                    userId: userId,
                    productId: productId
                }
            })
        );

        if (existingFavorite.Item) {
            return badRequest("Product already in favorites");
        }

        // 5. Crear el objeto favorito (usando los mismos nombres que Product)
        const favorite: Favorite = {
            userId: userId,
            productId: productId,
            name: name,      
            price: price,   
            addedAt: new Date().toISOString()
        };

        // 6. Guardar en DynamoDB
        await dynamo.send(
            new PutCommand({
                TableName: FAVORITES_TABLE,
                Item: favorite
            })
        );

        return ok({
            message: "Product added to favorites successfully",
            favorite: favorite
        });

    } catch (error) {
        console.error("Error in addFavorite:", error);
        return internalError("Internal Server Error");
    }
}

export const addFavorite = withCors(addFavoriteHandler);